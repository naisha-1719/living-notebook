import { useEffect, useState } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import { Node } from "@tiptap/core";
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
} from "lucide-react";
import katex from "katex";
import { ink, type Mark } from "./paper";
import { Popup } from "./Library";
const Equation = Node.create({
  name: "equation",
  inline: true,
  group: "inline",
  atom: true,
  addAttributes() {
    return { latex: { default: "" } };
  },
  renderHTML({ node }) {
    const el = document.createElement("span");
    el.className = "inlineEquation";
    el.setAttribute("aria-label", node.attrs.latex);
    katex.render(node.attrs.latex, el, {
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
    link: { openOnClick: true, autolink: false, protocols: ["https", "http"] },
    undoRedo: false,
  }),
  TaskList,
  TaskItem,
  TableKit,
  Equation,
];
export function TextBox({
  m,
  active,
  light,
  edit,
  pick,
  attach,
}: {
  m: Mark;
  active: boolean;
  light: boolean;
  edit: (m: Mark) => void;
  pick: (s: string) => void;
  attach: (e: Editor | null) => void;
}) {
  const editor = useEditor({
    extensions,
    content: m.rich || "",
    editable: active,
    editorProps: {
      attributes: { "aria-label": "Typed note", role: "textbox" },
    },
    onUpdate: ({ editor: e }) => edit({ ...m, rich: e.getJSON() }),
    onSelectionUpdate: ({ editor: e }) => {
      const { from, to } = e.state.selection;
      pick(e.state.doc.textBetween(from, to, " "));
    },
  });
  useEffect(() => {
    if (!editor) return;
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
        maxHeight: 1155 - m.y,
      }}
      className={"textBox " + (active ? "typing" : "")}
    >
      <EditorContent editor={editor} />
    </div>
  );
}
export function Formats({ ed, done }: { ed: Editor; done: () => void }) {
  const [pop, set] = useState(""),
    [val, type] = useState(""),
    [err, error] = useState("");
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
      ed.chain()
        .focus()
        .insertContent([
          { type: "equation", attrs: { latex: val } },
          { type: "text", text: " " },
        ])
        .run();
    } else {
      if (!/^https?:\/\/[^\s]+$/i.test(val)) {
        error("Use a full http or https address.");
        return;
      }
      if (ed.state.selection.empty)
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
    <div className="formats">
      {(
        [
          ["Heading", Heading2, () => cmd().toggleHeading({ level: 2 }).run()],
          ["Bold", Bold, () => cmd().toggleBold().run()],
          ["Italic", Italic, () => cmd().toggleItalic().run()],
          ["Underline", Underline, () => cmd().toggleUnderline().run()],
          ["Bullets", List, () => cmd().toggleBulletList().run()],
          ["Numbered list", ListOrdered, () => cmd().toggleOrderedList().run()],
          ["Checklist", ListChecks, () => cmd().toggleTaskList().run()],
          [
            "Table",
            Table,
            () =>
              cmd()
                .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                .run(),
          ],
          [
            "Link",
            Link,
            () => {
              type("https://");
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
              set("Equation");
            },
          ],
          ["Code block", Code, () => cmd().toggleCodeBlock().run()],
        ] as const
      ).map(([name, I, fn]) => (
        <button
          key={name}
          className="icon"
          aria-label={name}
          title={name}
          onMouseDown={(e) => e.preventDefault()}
          onClick={fn}
        >
          <I />
        </button>
      ))}
      <button className="link" onClick={done}>
        <Check />
        Done
      </button>
      {pop && (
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
            {err && <small>{err}</small>}
            <button disabled={!val.trim()} className="primary">
              Insert
            </button>
          </form>
        </Popup>
      )}
    </div>
  );
}
