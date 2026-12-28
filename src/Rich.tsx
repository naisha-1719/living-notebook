import { useEffect, useState, useLayoutEffect, useRef } from "react";
import {
  EditorContent,
  useEditor,
  useEditorState,
  type Editor,
} from "@tiptap/react";
import { Node, Mark as TipMark, type JSONContent } from "@tiptap/core";
import { Color, FontSize, TextStyle } from "@tiptap/extension-text-style";
import TextAlign from "@tiptap/extension-text-align";
import Image from "@tiptap/extension-image";
import { cleanPaste, webLink } from "./document";
import StarterKit from "@tiptap/starter-kit";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { TableKit } from "@tiptap/extension-table";
import {
  Bold,
  Italic,
  Underline,
  Heading2,
  List,
  ListOrdered,
  ListChecks,
  Table,
  Link,
  SquareFunction,
  Code,
  Check,
  Strikethrough,
  Quote,
  Highlighter,
  RemoveFormatting,
  Palette,
  ImagePlus,
  Minus,
} from "lucide-react";
import katex from "katex";
import { ink, type Mark } from "./paper";
import { Popup as EditorPopup } from "./Library";
import { createPortal } from "react-dom";

// Keep dialog buttons outside compact toolbar sizing and scroll rules.
function Popup(props: React.ComponentProps<typeof EditorPopup>) {
  return createPortal(
    <EditorPopup {...props} />,
    document.querySelector(".app")!,
  );
}
const Equation = Node.create({
  name: "equation",
  inline: true,
  group: "inline",
  atom: true,
  addAttributes() {
    return { latex: { default: "" } };
  },
  renderHTML({ node }) {
    const displayMode = node.type.name === "blockEquation";
    const el = document.createElement(displayMode ? "div" : "span");
    el.className = "inlineEquation";
    el.setAttribute("aria-label", node.attrs.latex);
    katex.render(node.attrs.latex, el, {
      displayMode,
      throwOnError: false,
      trust: false,
      maxSize: 15,
      maxExpand: 500,
    });
    return { dom: el };
  },
});
const extensions = [
  StarterKit.configure({
    link: {
      isAllowedUri: webLink,
      openOnClick: true,
      autolink: false,
      protocols: ["https", "http"],
    },
    undoRedo: false,
  }),
  TaskList,
  TaskItem,
  TableKit,
  Equation,
];
const bodyExtensions = [
  ...extensions,
  TextStyle,
  Color,
  FontSize,
  TextAlign.configure({ types: ["paragraph", "heading"] }),
  Image.configure({ allowBase64: true }),
  Equation.extend({ name: "blockEquation", inline: false, group: "block" }),
  TipMark.create({
    name: "highlight",
    parseHTML: () => [{ tag: "mark" }],
    renderHTML: () => ["mark", 0],
  }),
];
const emptyBody: JSONContent = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export function PageText({
  body,
  active,
  attach,
  pick,
  edit,
  resize,
}: {
  body?: JSONContent;
  active: boolean;
  attach: (e: Editor | null) => void;
  pick: (s: string) => void;
  edit: (value: JSONContent, group: boolean) => void;
  resize: (height: number) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const editor = useEditor({
    // Mount before creating the editor. A slow initial render can outlast
    // Tiptap's cleanup timer for an unmounted instance.
    immediatelyRender: false,
    extensions: bodyExtensions,
    content: body || emptyBody,
    editable: active,
    editorProps: {
      transformPastedHTML: cleanPaste,
      handleDrop: (_, event) => !!event.dataTransfer?.files.length,
      attributes: {
        "aria-label": "Page text",
        role: "textbox",
        "aria-multiline": "true",
        spellcheck: "true",
      },
    },
    onUpdate: ({ editor: e, transaction }) => {
      if (!e.isEditable) return;
      const step = transaction.steps[0]?.toJSON();
      const typing =
        transaction.steps.length === 1 &&
        step?.stepType === "replace" &&
        step.slice?.content?.[0]?.type === "text" &&
        step.from === step.to &&
        !transaction.getMeta("paste");
      edit(e.getJSON(), typing);
    },
    onSelectionUpdate: ({ editor: e }) => {
      if (!e.isEditable) return;
      const { from, to } = e.state.selection;
      pick(
        e.state.doc.textBetween(
          from,
          to,
          " ",
          (node) => node.attrs.latex || "",
        ),
      );
    },
  });
  useLayoutEffect(() => {
    if (!root.current) return;
    const ro = new ResizeObserver(([entry]) =>
      resize(Math.ceil(entry.contentRect.height)),
    );
    ro.observe(root.current);
    return () => ro.disconnect();
  }, [resize]);
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.setEditable(active, false);
    if (active) {
      attach(editor);
      editor.commands.focus(undefined, { scrollIntoView: false });
      return () => attach(null);
    }
    editor.commands.blur();
  }, [editor, active, attach]);
  // Undo, redo and page changes can supply a new committed document.
  useLayoutEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const next = body || emptyBody;
    if (JSON.stringify(editor.getJSON()) === JSON.stringify(next)) return;
    const previous = editor.state.doc.content;
    const cursor = editor.state.selection.from;
    editor.commands.setContent(next, { emitUpdate: false });
    const pos = previous.findDiffEnd(editor.state.doc.content)?.b ?? cursor;
    editor.commands.setTextSelection(
      Math.min(pos, editor.state.doc.content.size - 1),
    );
  }, [body, editor]);
  return (
    <div className={"pageText " + (active ? "inputActive" : "")} ref={root}>
      <EditorContent editor={editor} />
    </div>
  );
}
export function TextBox({
  m,
  active,
  light,
  height = 1155,
  edit,
  pick,
  attach,
}: {
  m: Mark;
  active: boolean;
  light: boolean;
  height?: number;
  edit: (m: Mark) => void;
  pick: (s: string) => void;
  attach: (e: Editor | null) => void;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    content: m.rich || "",
    editable: active,
    editorProps: {
      transformPastedHTML: cleanPaste,
      attributes: { "aria-label": "Typed note", role: "textbox" },
    },
    onUpdate: ({ editor: e }) => edit({ ...m, rich: e.getJSON() }),
    onSelectionUpdate: ({ editor: e }) => {
      const { from, to } = e.state.selection;
      pick(e.state.doc.textBetween(from, to, " "));
    },
  });
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.setEditable(active, false);
    if (active) {
      attach(editor);
      editor.commands.focus("end");
      return () => attach(null);
    }
  }, [active, editor]);
  useEffect(() => {
    if (
      editor &&
      !editor.isDestroyed &&
      JSON.stringify(editor.getJSON()) !== JSON.stringify(m.rich) &&
      m.rich
    )
      editor.commands.setContent(m.rich, { emitUpdate: false });
  }, [m.rich, editor]);
  return (
    <div
      data-mark={m.id}
      style={{
        left: m.x,
        top: m.y,
        width: m.w,
        color: ink(m.color, light),
        fontSize: m.size,
        maxHeight: height - m.y,
      }}
      className={"textBox " + (active ? "typing" : "")}
    >
      <EditorContent editor={editor} />
    </div>
  );
}
export function Formats({
  ed,
  done,
  image,
}: {
  ed: Editor;
  done?: () => void;
  image?: () => void;
}) {
  const body = !done;
  const state = useEditorState({
    editor: ed,
    selector: ({ editor: e }) => ({
      level: e.getAttributes("heading").level || 0,
      table: e.isActive("table"),
      size: e.getAttributes("textStyle").fontSize || "",
      color: e.getAttributes("textStyle").color,
      align:
        e.getAttributes("heading").textAlign ||
        e.getAttributes("paragraph").textAlign ||
        "left",
      link: e.isActive("link"),
      active: Object.fromEntries(
        Object.entries({
          Bold: "bold",
          Italic: "italic",
          Underline: "underline",
          Bullets: "bulletList",
          "Numbered list": "orderedList",
          Checklist: "taskList",
          "Code block": "codeBlock",
          Heading: "heading",
          Strikethrough: "strike",
          Highlight: "highlight",
          Quote: "blockquote",
          Link: "link",
        }).map(([label, mark]) => [label, e.isActive(mark)]),
      ),
    }),
  });
  const [pop, set] = useState(""),
    [val, type] = useState(""),
    [err, error] = useState("");
  const [display, block] = useState(false);
  const [language, lang] = useState("python");
  function insert() {
    if (pop === "Equation") {
      try {
        katex.renderToString(val, {
          trust: false,
          maxSize: 15,
          maxExpand: 500,
        });
      } catch {
        error("Check your LaTeX syntax.");
        return;
      }
      if (display)
        cmd()
          .insertContent({ type: "blockEquation", attrs: { latex: val } })
          .run();
      else
        ed.chain()
          .focus()
          .insertContent([
            { type: "equation", attrs: { latex: val } },
            { type: "text", text: " " },
          ])
          .run();
    } else {
      if (!webLink(val)) {
        error("Use a full http or https address.");
        return;
      }
      if (state.link)
        cmd().extendMarkRange("link").setLink({ href: val }).run();
      else if (ed.state.selection.empty)
        ed.chain()
          .focus()
          .insertContent({
            type: "text",
            text: val,
            marks: [{ type: "link", attrs: { href: val } }],
          })
          .run();
      else ed.chain().focus().setLink({ href: val }).run();
    }
    set("");
  }
  const cmd = () => ed.chain().focus();
  return (
    <div
      className={"formats" + (body ? " bodyFormats" : "")}
      role="group"
      aria-label="Text formatting"
    >
      {body && (
        <select
          aria-label="Paragraph style"
          value={state.level}
          onChange={(e) => {
            const level = Number(e.target.value) as 1 | 2 | 3;
            if (level) cmd().setHeading({ level }).run();
            else cmd().setParagraph().run();
          }}
        >
          <option value="0">Paragraph</option>
          {[1, 2, 3].map((i) => (
            <option key={i} value={i}>
              Heading {i}
            </option>
          ))}
        </select>
      )}
      {body && (
        <>
          <select
            aria-label="Font size"
            title="Font size"
            value={state.size}
            onChange={(e) =>
              e.target.value
                ? cmd().setFontSize(e.target.value).run()
                : cmd().unsetFontSize().run()
            }
          >
            <option value="">Auto</option>
            {[12, 14, 16, 18, 20, 22, 24, 28, 32, 36, 42, 48].map((i) => (
              <option key={i} value={i + "px"}>
                {i}
              </option>
            ))}
          </select>
          <label className="picker" title="Text colour">
            <Palette style={{ color: state.color }} />
            <input
              type="color"
              aria-label="Text colour"
              value={state.color?.startsWith("#") ? state.color : "#b9a7f5"}
              onChange={(e) => ed.chain().setColor(e.target.value).run()}
            />
          </label>
        </>
      )}
      {(
        [
          ["Heading", Heading2, () => cmd().toggleHeading({ level: 2 }).run()],
          ["Bold", Bold, () => cmd().toggleBold().run()],
          ["Italic", Italic, () => cmd().toggleItalic().run()],
          ["Underline", Underline, () => cmd().toggleUnderline().run()],
          ...(body
            ? ([
                [
                  "Strikethrough",
                  Strikethrough,
                  () => cmd().toggleStrike().run(),
                ],
                [
                  "Highlight",
                  Highlighter,
                  () => cmd().toggleMark("highlight").run(),
                ],
              ] as const)
            : []),
          ["Bullets", List, () => cmd().toggleBulletList().run()],
          ["Numbered list", ListOrdered, () => cmd().toggleOrderedList().run()],
          ["Checklist", ListChecks, () => cmd().toggleTaskList().run()],
          [
            "Table",
            Table,
            () =>
              body || state.table
                ? set("Table")
                : cmd()
                    .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                    .run(),
          ],
          [
            "Link",
            Link,
            () => {
              type(ed.getAttributes("link").href || "https://");
              error("");
              set("Link");
            },
          ],
          [
            "Equation",
            SquareFunction,
            () => {
              type("");
              error("");
              block(false);
              set("Equation");
            },
          ],
          [
            "Code block",
            Code,
            () => {
              if (!body) return cmd().toggleCodeBlock().run();
              lang(ed.getAttributes("codeBlock").language || "python");
              set("Code block");
            },
          ],
          ...(body
            ? ([
                ["Insert image", ImagePlus, () => image?.()],
                ["Quote", Quote, () => cmd().toggleBlockquote().run()],
                ["Divider", Minus, () => cmd().setHorizontalRule().run()],
                [
                  "Clear formatting",
                  RemoveFormatting,
                  () => cmd().unsetAllMarks().clearNodes().run(),
                ],
              ] as const)
            : []),
        ] as const
      )
        .filter(([name]) => !body || name !== "Heading")
        .map(([name, I, fn]) => (
          <button
            key={name}
            className="icon"
            aria-label={name}
            title={name}
            aria-pressed={state.active[name]}
            onMouseDown={(e) => e.preventDefault()}
            onClick={fn}
          >
            <I />
          </button>
        ))}
      {body && (
        <select
          title="Text alignment"
          aria-label="Text alignment"
          value={state.align}
          onChange={(e) => cmd().setTextAlign(e.target.value).run()}
        >
          {["left", "center", "right", "justify"].map((a) => (
            <option value={a} key={a}>
              {a === "center" ? "Centre" : a[0].toUpperCase() + a.slice(1)}
            </option>
          ))}
        </select>
      )}
      {done && (
        <button className="link" onClick={done}>
          <Check />
          Done
        </button>
      )}
      {pop === "Table" && (
        <Popup title="Table" close={() => set("")}>
          {!state.table ? (
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                cmd()
                  .insertTable({
                    rows: Number(data.get("rows")),
                    cols: Number(data.get("cols")),
                    withHeaderRow: data.has("header"),
                  })
                  .run();
                set("");
              }}
            >
              <label>
                Rows
                <input
                  type="number"
                  min="1"
                  max="50"
                  required
                  defaultValue={3}
                  name="rows"
                />
              </label>
              <label>
                Columns
                <input
                  type="number"
                  min="1"
                  max="12"
                  required
                  defaultValue={3}
                  name="cols"
                />
              </label>
              <label className="row">
                <input type="checkbox" name="header" defaultChecked /> Header
                row
              </label>
              <button className="primary">Insert</button>
            </form>
          ) : (
            <div className="stack">
              {(
                [
                  ["Add row", "addRowAfter"],
                  ["Add column", "addColumnAfter"],
                  ["Remove row", "deleteRow"],
                  ["Remove column", "deleteColumn"],
                  ["Remove table", "deleteTable"],
                ] as const
              ).map(([label, action]) => (
                <button
                  key={label}
                  onClick={() => {
                    set("");
                    cmd()[action]().run();
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </Popup>
      )}
      {pop === "Code block" && (
        <Popup title={pop} close={() => set("")}>
          <div className="stack">
            <label>
              Language
              <select value={language} onChange={(e) => lang(e.target.value)}>
                {[
                  "python",
                  "javascript",
                  "typescript",
                  "java",
                  "c",
                  "cpp",
                  "sql",
                  "r",
                  "rust",
                  "html",
                  "css",
                  "json",
                  "bash",
                  "plaintext",
                ].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <button
              className="primary"
              onClick={() => {
                if (state.active["Code block"])
                  cmd().updateAttributes("codeBlock", { language }).run();
                else cmd().setCodeBlock({ language }).run();
                set("");
              }}
            >
              {state.active["Code block"] ? "Apply" : "Insert"}
            </button>
            {state.active["Code block"] && (
              <button
                onClick={() => {
                  cmd().setParagraph().run();
                  set("");
                }}
              >
                Convert to paragraph
              </button>
            )}
          </div>
        </Popup>
      )}
      {pop && pop !== "Table" && pop !== "Code block" && (
        <Popup title={pop} close={() => set("")}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              insert();
            }}
          >
            <label>
              {pop === "Link" ? "Link URL" : "LaTeX equation"}
              <input
                maxLength={500}
                autoFocus
                value={val}
                onChange={(e) => type(e.target.value)}
              />
            </label>
            {pop === "Equation" && body && (
              <label>
                Display
                <select
                  value={display ? "block" : "inline"}
                  onChange={(e) => block(e.target.value === "block")}
                >
                  <option value="inline">Inline</option>
                  <option value="block">Block</option>
                </select>
              </label>
            )}
            {err && <small>{err}</small>}
            {pop === "Link" && state.link && (
              <button
                type="button"
                onClick={() => {
                  cmd().extendMarkRange("link").unsetLink().run();
                  set("");
                }}
              >
                Remove link
              </button>
            )}
            <button disabled={!val.trim()} className="primary">
              Insert
            </button>
          </form>
        </Popup>
      )}
    </div>
  );
}
