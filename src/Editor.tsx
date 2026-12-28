import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as PE,
  type ReactNode,
} from "react";
import { getStroke } from "perfect-freehand";
import type { Editor as TipEditor } from "@tiptap/core";
import {
  PenTool,
  Keyboard,
  Pencil,
  Highlighter,
  Eraser,
  MousePointer2,
  Type,
  Square,
  Circle,
  Triangle,
  Minus,
  MoveUpRight,
  ImagePlus,
  Undo2,
  Redo2,
  Maximize,
  Minimize,
  PanelRight,
  Plus,
  Copy,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Files,
  Hand,
  Check,
  Palette,
  BookOpen,
  Save,
  NotebookPen,
  Ellipsis,
  Lightbulb,
  ZoomIn,
  ZoomOut,
  Grid,
  X,
} from "lucide-react";
import { useApp } from "./context";
import { courses } from "./data";
import { useLibrary, LibraryView, NoteActions, Popup } from "./Library";
import {
  blank,
  inputModes,
  bodyOrigin,
  inkBottom,
  type InputMode,
  uid,
  ink,
  inks,
  W,
  H,
  white,
  gold,
  type Note,
  type Tool,
  type Mark,
  type Sheet,
  type Block,
} from "./paper";
import { Vector, PageArt, plain } from "./PageArt";
import { gradientExample } from "./document";
import "./document.css";
import { PageText, TextBox, Formats } from "./Rich";
import {
  ToolsPanel,
  InlineBlock,
  suggestions,
  topic,
  makeBlock,
} from "./Inline";
import { Viewer } from "./Sources";
const tools = [
  ["Select", MousePointer2],
  ["Pan", Hand],
  ["Pen", PenTool],
  ["Pencil", Pencil],
  ["Highlighter", Highlighter],
  ["Eraser", Eraser],
  ["Text", Type],
  ["Rectangle", Square],
  ["Ellipse", Circle],
  ["Triangle", Triangle],
  ["Line", Minus],
  ["Arrow", MoveUpRight],
] as const;
type Point = [number, number, number];
function stroke(points: Point[], size: number, pressure: boolean) {
  const p = getStroke(points, {
    size,
    thinning: 0.5,
    smoothing: 0.62,
    streamline: 0.45,
    simulatePressure: !pressure,
    last: true,
  });
  if (!p.length) return "";
  const mid = (a: number[], b: number[]) =>
    [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2].map((x) => x.toFixed(1)).join(" ");
  return (
    "M" +
    mid(p.at(-1)!, p[0]) +
    " Q" +
    p
      .map(
        (a, i) =>
          a.map((n) => n.toFixed(1)).join(" ") +
          " " +
          mid(a, p[(i + 1) % p.length]),
      )
      .join(" ") +
    "Z"
  );
}
const clamp = (x: number, min: number, max: number) =>
  Math.min(max, Math.max(min, x));
function icon(
  label: string,
  el: ReactNode,
  fn: () => void,
  active?: boolean,
  disabled = false,
) {
  return (
    <button
      className="icon"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={fn}
    >
      {el}
    </button>
  );
}
export default function Editor() {
  const { note } = useLibrary();
  return note ? <Workspace key={note.id} n={note} /> : <LibraryView />;
}
function Workspace({ n }: { n: Note }) {
  const { s, open, go, toast } = useApp(),
    { change, bookOf, status, save, show } = useLibrary();
  const [tool, select] = useState<Tool>("Pen"),
    [width, size] = useState(4),
    [color, paint] = useState(white),
    [hi, highlight] = useState(gold),
    [selected, pick] = useState(""),
    [quote, excerpt] = useState(""),
    [ed, attach] = useState<TipEditor | null>(null);
  const [bodyEditor, bind] = useState<TipEditor | null>(null),
    [bodyHeight, measure] = useState(0),
    [keyboard, typeHere] = useState(false);
  const typedAt = useRef(0);
  const [studio, rail] = useState(window.innerWidth >= 1150),
    [full, focus] = useState(false),
    [thumbs, toggle] = useState(false),
    [pop, menu] = useState(""),
    [view, mode] = useState(0),
    [zoom, magnify] = useState(100),
    [scale, fit] = useState(0.8),
    [draft, draw] = useState<Mark>(),
    [erased, rub] = useState<string[]>([]);
  const stage = useRef<HTMLDivElement>(null),
    paper = useRef<HTMLDivElement>(null),
    file = useRef<HTMLInputElement>(null),
    past = useRef<Note[]>([]),
    future = useRef<Note[]>([]);
  const drag = useRef<{
    pointer: number;
    origin: Point;
    points: Point[];
    m?: Mark;
    erase: string[];
    next?: Mark;
  } | null>(null);
  const page = n.pages[n.pos],
    source = s.sources.find((x) => x.id === page.source?.id),
    chosen = page.marks.find((m) => m.id === selected),
    course = bookOf(n).course;
  const compare = view === 2,
    enhanced = view === 1,
    exists = !!page.blocks.length,
    editable = !enhanced;
  const input = n.inputMode ?? "Handwriting",
    doc = input === "Typing",
    hybrid = input === "Hybrid",
    typing = doc || (hybrid && keyboard);
  const top = bodyOrigin(page);
  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 1149px)");
    const closeOnResize = () => {
      if (narrow.matches) rail(false);
    };
    narrow.addEventListener("change", closeOnResize);
    return () => narrow.removeEventListener("change", closeOnResize);
  }, []);
  const height = Math.max(
    H,
    inkBottom(page),
    page.body || hybrid ? top + bodyHeight : 0,
  );
  useLayoutEffect(() => {
    if (stage.current)
      stage.current.scrollTo(
        0,
        hybrid && (typing || page.body) ? Math.max(0, top * scale - 32) : 0,
      );
  }, [input, page.id, enhanced]);
  useLayoutEffect(() => {
    if (hybrid && typing && !page.body && top > 0)
      stage.current?.scrollTo(0, Math.max(0, top * scale - 32));
  }, [typing]);
  function switchInput(next: InputMode) {
    if (input === next) return;
    toolChange("Pen");
    typeHere(false);
    change({ ...n, inputMode: next });
  }
  function example() {
    const pages = [...n.pages];
    let pos = pages.findIndex((p) => p.example);
    const fresh = pos === -1;
    if (fresh) {
      pos = pages.length;
      pages.push({
        ...blank(page),
        paper: "Blank",
        body: gradientExample(),
        bodyTop: 0,
        example: true,
      });
    }
    commit({ ...n, pages, pos, inputMode: "Typing" }, fresh);
    toolChange("Pen");
    mode(0);
    magnify(100);
    menu("");
    stage.current?.scrollTo(0, 0);
  }
  const activeColor = tool === "Highlighter" ? hi : color;
  const context = quote || (chosen ? plain(chosen) : "");
  const demo =
    n.demo ||
    (!course &&
      n.week === 5 &&
      n.lecture === 7 &&
      (!page.source || !!source?.path));
  const supported =
    demo && s.sources.some((x) => x.id === "slides" && x.selected);
  const idx = topic(context, n.pos === 2 ? 5 : 3);
  useLayoutEffect(() => {
    if (!stage.current) return;
    const ro = new ResizeObserver(([e]) =>
      fit(((Math.max(240, e.contentRect.width) / W) * zoom) / 100),
    );
    ro.observe(stage.current);
    return () => ro.disconnect();
  }, [zoom, enhanced]);
  useEffect(() => {
    if (!exists) mode(0);
  }, [exists]);
  useEffect(() => {
    const root = document.querySelector(".app")!;
    root.classList.toggle("focusWrite", full);
    return () => root.classList.remove("focusWrite");
  }, [full]);
  function resetSelection() {
    typedAt.current = 0;
    pick("");
    excerpt("");
    attach(null);
  }
  function toolChange(t: Tool) {
    select(t);
    resetSelection();
  }
  function commit(next: Note, track = true) {
    if (track) {
      typedAt.current = 0;
      past.current = [...past.current.slice(-59), n];
      future.current = [];
    }
    change(next);
  }
  function update(info: Partial<Sheet>, track = true) {
    commit(
      {
        ...n,
        pages: n.pages.map((p, i) => (i === n.pos ? { ...page, ...info } : p)),
      },
      track,
    );
  }
  function alter(m: Mark) {
    update({ marks: page.marks.map((x) => (x.id === m.id ? m : x)) });
  }
  function removeMark() {
    if (!chosen) return;
    update({ marks: page.marks.filter((x) => x.id !== chosen.id) });
    resetSelection();
  }
  function history(back: boolean) {
    const [from, to] = back ? [past, future] : [future, past];
    const prev = from.current.pop();
    if (prev) {
      to.current.push(n);
      resetSelection();
      change({ ...prev, inputMode: n.inputMode });
      mode(0);
    }
  }
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (document.querySelector("dialog[open]")) return;
      if (e.key === "Escape") {
        if (full) focus(false);
        else toolChange("Pen");
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        save();
      }
      if ((e.target as HTMLElement).matches("input,textarea,select")) return;
      if (
        (e.ctrlKey || e.metaKey) &&
        ["z", "y"].includes(e.key.toLowerCase())
      ) {
        e.preventDefault();
        history(e.key.toLowerCase() === "z" && !e.shiftKey);
      }
      if (
        !typing &&
        tool === "Select" &&
        ["Delete", "Backspace"].includes(e.key)
      )
        removeMark();
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });
  function pageOp(op: number | "new" | "copy" | "delete") {
    const pages = [...n.pages];
    let pos = n.pos;
    if (op === "new" || op === "copy") {
      pages.splice(
        ++pos,
        0,
        op === "copy" ? { ...page, id: uid(), example: false } : blank(page),
      );
    } else if (op === "delete") {
      if (pages.length === 1) return;
      pages.splice(pos, 1);
      pos = Math.max(0, pos - 1);
    } else pos = op;
    commit({ ...n, pages, pos }, typeof op !== "number");
    menu("");
    mode(0);
    resetSelection();
    magnify(100);
    if (stage.current) stage.current.scrollTo(0, 0);
  }
  function point(e: PE): Point {
    const r = paper.current!.getBoundingClientRect();
    return [
      clamp((e.clientX - r.left) / scale, 0, W),
      clamp((e.clientY - r.top) / scale, 0, height),
      e.pressure || 0.5,
    ];
  }
  function hit(target: Element | null) {
    return target?.closest<HTMLElement>("[data-mark]")?.dataset.mark;
  }
  function down(e: PE<HTMLDivElement>) {
    if (
      typing ||
      e.button !== 0 ||
      drag.current ||
      !e.isPrimary ||
      (e.target as Element).closest(".typing") ||
      (tool === "Pan" && e.pointerType !== "mouse")
    )
      return;
    const [x, y, p] = point(e),
      origin: Point = [x, y, p],
      id = hit(e.target as Element),
      found = page.marks.find((x) => x.id === id);
    e.preventDefault();
    if (tool === "Text") {
      if (found?.kind === "Text") {
        pick(found.id);
        excerpt("");
        return;
      }
      const m: Mark = {
        id: uid(),
        kind: "Text",
        x: Math.min(x, W - 270),
        y: Math.min(y, height - 115),
        w: clamp(W - x - 18, 250, 600),
        h: 70,
        color,
        size: 28,
        rich: { type: "doc", content: [{ type: "paragraph" }] },
      };
      update({ marks: [...page.marks, m] });
      pick(m.id);
      excerpt("");
      return;
    }
    if (tool === "Pan") {
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { origin, pointer: e.pointerId, points: [], erase: [] };
      return;
    }
    if (tool === "Select") {
      pick(id || "");
      excerpt("");
      if (!found) return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const m: Mark =
      found && tool === "Select"
        ? found
        : {
            kind: tool,
            id: uid(),
            x,
            y,
            w: 0,
            h: 0,
            size: width,
            color: activeColor,
          };
    const erase = tool === "Eraser" && id ? [id] : [];
    drag.current = { origin, pointer: e.pointerId, points: [origin], m, erase };
    rub(erase);
    if (tool !== "Select") move(e);
  }
  function move(e: PE<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    if (tool === "Pan") {
      stage.current?.scrollBy(-e.movementX, -e.movementY);
      return;
    }
    if (!d.m) return;
    if (tool === "Eraser") {
      const id = hit(document.elementFromPoint(e.clientX, e.clientY));
      if (id && !d.erase.includes(id)) {
        d.erase.push(id);
        rub([...d.erase]);
      }
      return;
    }
    const [x, y, p] = point(e),
      m = d.m,
      dx = x - d.origin[0],
      dy = y - d.origin[1];
    let next: Mark = { ...m, w: dx, h: dy };
    if (tool === "Select") {
      next = {
        ...m,
        x: clamp(m.x + dx, -Math.min(m.w, 0), W - Math.max(m.w, 0)),
        y: clamp(m.y + dy, -Math.min(m.h, 0), height - Math.max(m.h, 0)),
      };
    } else if (["Pen", "Highlighter", "Pencil"].includes(tool)) {
      d.points.push([x, y, p]);
      const xs = d.points.map((v) => v[0]),
        ys = d.points.map((v) => v[1]),
        x0 = Math.min(...xs),
        y0 = Math.min(...ys);
      const pts: Point[] = d.points.map(([u, v, a]) => [u - x0, v - y0, a]);
      next = {
        ...m,
        x: x0,
        y: y0,
        w: Math.max(...xs) - x0,
        h: Math.max(...ys) - y0,
        size:
          tool === "Pen" ? 0 : tool === "Pencil" ? width * 0.65 : width * 5 + 8,
        ink:
          tool === "Pen"
            ? stroke(pts, width, e.pointerType === "pen")
            : "M" +
              pts.map(([a, b]) => a.toFixed(1) + " " + b.toFixed(1)).join("L"),
      };
    }
    d.next = next;
    draw(next);
  }
  function end(e: PE, cancel = false) {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    drag.current = null;
    draw(undefined);
    rub([]);
    if (cancel) return;
    if (tool === "Eraser") {
      if (d.erase.length)
        update({ marks: page.marks.filter((x) => !d.erase.includes(x.id)) });
    } else if (d.next) {
      if (tool === "Select") alter(d.next);
      else update({ marks: [...page.marks, d.next] });
    }
  }
  async function insert(file: File) {
    try {
      if (
        !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
        file.size > 20000000
      )
        throw Error();
      const im = await createImageBitmap(file),
        canvas = document.createElement("canvas"),
        factor = Math.min(1, 1600 / Math.max(im.width, im.height));
      canvas.width = Math.max(1, im.width * factor);
      canvas.height = Math.max(1, im.height * factor);
      canvas.getContext("2d")!.drawImage(im, 0, 0, canvas.width, canvas.height);
      im.close();
      const src = canvas.toDataURL("image/webp", 0.9);
      if (typing) {
        if (bodyEditor?.isEditable && !bodyEditor.isDestroyed)
          bodyEditor.chain().focus().setImage({ src, alt: file.name }).run();
        return;
      }
      const w = Math.min(440, (650 * canvas.width) / canvas.height);
      const m: Mark = {
        id: uid(),
        kind: "Image",
        x: 90,
        y: 90,
        w,
        h: (w * canvas.height) / canvas.width,
        color,
        size: 1,
        src,
      };
      update({ marks: [...page.marks, m] });
      toolChange("Select");
      pick(m.id);
    } catch {
      toast("Choose a readable PNG, JPG or WebP up to 20 MB.");
    }
  }
  function convert() {
    if (!demo || !s.sources.some((x) => x.id === "slides" && x.selected)) {
      toast(
        "Create Living Notes uses the prepared Week 5 lecture. Select Lecture 7 in Sources.",
      );
      return;
    }
    const blocks = suggestions().filter(
      (b) => !page.blocks.some((x) => x.kind === b.kind),
    );
    if (blocks.length) update({ blocks: [...blocks, ...page.blocks] });
    mode(2);
    magnify(100);
    resetSelection();
    if (window.innerWidth < 1150) rail(false);
  }
  function add(b: Block) {
    resetSelection();
    update({ blocks: [b, ...page.blocks] });
    mode(0);
    if (window.innerWidth < 1150) rail(false);
    requestAnimationFrame(() =>
      document
        .getElementById("block-" + b.id)
        ?.scrollIntoView({ block: "center" }),
    );
  }
  const visible = page.marks
    .filter((m) => !erased.includes(m.id))
    .map((m) => (m.id === draft?.id ? draft : m));
  if (draft && tool !== "Select") visible.push(draft);
  const pages = (
    <div className="thumbStrip">
      {n.pages.map((x, i) => (
        <button
          key={x.id}
          aria-label={"Page " + (i + 1)}
          aria-pressed={i === n.pos}
          onClick={() => pageOp(i)}
        >
          <PageArt page={x} />
          {i + 1}
        </button>
      ))}
    </div>
  );
  const action = (mode: number) => {
    resetSelection();
    magnify(100);
    if (mode === 2 && window.innerWidth < 1150) rail(false);
  };
  return (
    <div className={"editorLayout " + (studio && !full ? "withStudio" : "")}>
      <section className="writing">
        <div className="noteTitle">
          <div>
            <small>
              {courses[course].name} · Week {n.week} · Lecture {n.lecture}
            </small>
            <button
              className="plain noteName"
              onClick={() => show({ op: "Rename note", id: n.id })}
            >
              {n.title}
            </button>
          </div>
          <div className="row">
            {icon("Note options", <Ellipsis />, () => menu("Note options"))}
            <button
              className="saveNote"
              title="Save note"
              aria-label="Save note"
              onClick={() => {
                save();
                toast("Saving to this browser");
              }}
            >
              <Save />
              {status}
            </button>
            {demo && (
              <button className="primary" onClick={convert}>
                <NotebookPen />
                Create Living Notes
              </button>
            )}
            {icon(
              full ? "Exit focus mode" : "Focus mode",
              full ? <Minimize /> : <Maximize />,
              () => focus(!full),
            )}
            {!full &&
              !studio &&
              icon("Learning tools", <PanelRight />, () => rail(true))}
          </div>
        </div>
        {exists && (
          <div className="tabs modes">
            {["My original notes", "Enhanced notes", "Side by side"].map(
              (x, i) => (
                <button
                  key={x}
                  aria-pressed={view === i}
                  onClick={() => {
                    action(i);
                    mode(i);
                  }}
                >
                  {x}
                </button>
              ),
            )}
          </div>
        )}
        {editable && (
          <>
            <div className={"writeTools" + (typing ? " documentTools" : "")}>
              {hybrid && (
                <button
                  className="link swapTool"
                  onClick={() => {
                    toolChange("Pen");
                    typeHere(!keyboard);
                  }}
                >
                  {typing ? (
                    <>
                      <PenTool />
                      Draw
                    </>
                  ) : (
                    <>
                      <Keyboard />
                      Type
                    </>
                  )}
                </button>
              )}
              {icon(
                "Undo",
                <Undo2 />,
                () => history(true),
                undefined,
                !past.current.length,
              )}
              {icon(
                "Redo",
                <Redo2 />,
                () => history(false),
                undefined,
                !future.current.length,
              )}
              <i />
              {typing ? (
                bodyEditor &&
                !bodyEditor.isDestroyed && (
                  <Formats
                    ed={bodyEditor}
                    image={() => file.current?.click()}
                  />
                )
              ) : (
                <>
                  {tools.map(([name, I]) => (
                    <button
                      key={name}
                      aria-label={name}
                      title={name}
                      aria-pressed={tool === name}
                      onClick={() => toolChange(name)}
                    >
                      <I />
                    </button>
                  ))}
                  {icon("Insert image", <ImagePlus />, () =>
                    file.current?.click(),
                  )}
                </>
              )}
              <input
                type="file"
                ref={file}
                hidden
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void insert(f);
                  e.target.value = "";
                }}
              />
              {!typing && (
                <>
                  <i />
                  {inks.slice(0, 4).map((c) => (
                    <button
                      aria-label={"Ink " + c}
                      title={c}
                      className="swatch"
                      key={c}
                      aria-pressed={c === activeColor}
                      onClick={() =>
                        tool === "Highlighter" ? highlight(c) : paint(c)
                      }
                    >
                      <span style={{ background: ink(c, page.light) }} />
                    </button>
                  ))}
                  <label className="picker" title="Custom ink">
                    <Palette />
                    <input
                      type="color"
                      aria-label="Custom ink"
                      value={activeColor}
                      onChange={(e) =>
                        tool === "Highlighter"
                          ? highlight(e.target.value)
                          : paint(e.target.value)
                      }
                    />
                  </label>
                  <label className="strokeWidth">
                    <input
                      aria-label="Stroke width"
                      title={"Stroke width " + width}
                      type="range"
                      min={1}
                      max={12}
                      value={width}
                      onChange={(e) => size(+e.target.value)}
                    />
                    {width}
                  </label>
                </>
              )}
            </div>
            {!typing && tool === "Text" && ed && !ed.isDestroyed && (
              <Formats ed={ed} done={() => toolChange("Select")} />
            )}
            {!typing && tool === "Text" && !chosen && (
              <small className="instruction">
                Tap the page to insert text or edit a typed block.
              </small>
            )}
          </>
        )}
        <div className="paperOptions">
          {icon("Page thumbnails", <Files />, () => toggle(!thumbs), thumbs)}
          {icon(
            "Previous page",
            <ChevronLeft />,
            () => pageOp(n.pos - 1),
            undefined,
            n.pos === 0,
          )}
          <small>
            {n.pos + 1} / {n.pages.length}
          </small>
          {icon(
            "Next page",
            <ChevronRight />,
            () => pageOp(n.pos + 1),
            undefined,
            n.pos === n.pages.length - 1,
          )}
          {icon("New page", <Plus />, () => pageOp("new"))}
          {icon("Duplicate page", <Copy />, () => pageOp("copy"))}
          {icon(
            "Delete page",
            <Trash2 />,
            () => menu("Delete page"),
            undefined,
            n.pages.length === 1,
          )}
          {editable && (
            <div className="inputModes" role="group" aria-label="Editing mode">
              {inputModes.map((name) => (
                <button
                  key={name}
                  aria-pressed={name === input}
                  onClick={() => switchInput(name)}
                >
                  {name}
                </button>
              ))}
            </div>
          )}
          <span className="push" />
          {editable && demo && input !== "Handwriting" && (
            <button
              className="link sampleAction"
              title="Open the optional Gradient Descent page"
              onClick={example}
            >
              Typed example
            </button>
          )}
          {page.blocks.some((b) => b.kind === "Visualise") && (
            <button
              className="link jump"
              onClick={() => {
                const b = page.blocks.find((b) => b.kind === "Visualise")!;
                if (b.closed)
                  update({
                    blocks: page.blocks.map((x) =>
                      x.id === b.id ? { ...x, closed: false } : x,
                    ),
                  });
                requestAnimationFrame(() =>
                  document
                    .getElementById("block-" + b.id)
                    ?.scrollIntoView({ block: "start" }),
                );
              }}
            >
              Graph
            </button>
          )}
          {!source &&
            icon("Paper settings", <Grid />, () => menu("Paper settings"))}
          {icon(
            "Zoom out",
            <ZoomOut />,
            () => magnify(Math.max(50, zoom - 25)),
            undefined,
            zoom <= 50 || enhanced,
          )}
          <button
            className="link"
            onClick={() => magnify(100)}
            title="Fit width"
          >
            {zoom}%
          </button>
          {icon(
            "Zoom in",
            <ZoomIn />,
            () => magnify(Math.min(300, zoom + 25)),
            undefined,
            zoom >= 300 || enhanced,
          )}
        </div>
        {thumbs && pages}
        {((chosen && tool === "Select") || quote) && (
          <div
            className="selectionMenu"
            onMouseDown={(e) => e.preventDefault()}
          >
            <small>
              {context.slice(0, 48) || "Selected mark · using page context"}
            </small>
            {tool === "Select" && chosen?.kind === "Text" && (
              <button onClick={() => select("Text")}>Edit text</button>
            )}
            {chosen &&
              tool === "Select" &&
              icon("Delete selection", <Trash2 />, removeMark)}
            {supported && (
              <>
                <button onClick={() => add(makeBlock("Explain", idx, context))}>
                  <Lightbulb />
                  Explain
                </button>
                <button
                  onClick={() => add(makeBlock("Visualise", idx, context))}
                >
                  Visualise
                </button>
              </>
            )}
            {context && (
              <button
                onClick={() =>
                  add(
                    makeBlock(
                      "Create flashcard",
                      supported ? idx : -1,
                      context,
                    ),
                  )
                }
              >
                Flashcard
              </button>
            )}
            {(!studio || full) && (
              <button
                onClick={() => {
                  rail(true);
                  focus(false);
                }}
              >
                More actions
              </button>
            )}
            {icon("Clear selection", <X />, resetSelection)}
          </div>
        )}
        <div className={"pagesBody " + (compare ? "splitView" : "")}>
          {editable && (
            <section className="sheetColumn">
              {compare && <small>My original notes</small>}
              {doc && (page.marks.length > 0 || page.source) && (
                <small className="inkNotice">
                  Handwriting and source pages are visible in Hybrid.
                </small>
              )}
              <div className="paperStage" ref={stage}>
                <div
                  style={
                    doc
                      ? { zoom: zoom / 100 }
                      : {
                          width: W * scale,
                          height: height * scale,
                          margin: "auto",
                        }
                  }
                >
                  <div
                    ref={paper}
                    data-paper={page.paper}
                    className={
                      "inkPage " +
                      (doc ? "documentPage " : "") +
                      (typing ? "writingText " : "") +
                      (page.light ? "lightPaper " : "") +
                      (tool === "Pan"
                        ? "panMode"
                        : tool === "Select"
                          ? "selectMode"
                          : "")
                    }
                    style={
                      doc
                        ? undefined
                        : { height, transform: "scale(" + scale + ")" }
                    }
                    onPointerDown={down}
                    onPointerMove={move}
                    onPointerUp={(e) => end(e)}
                    onPointerCancel={(e) => end(e, true)}
                    onLostPointerCapture={(e) => end(e, true)}
                  >
                    {(doc || hybrid || page.body) && (
                      <div
                        style={
                          doc
                            ? undefined
                            : { position: "absolute", top, width: W }
                        }
                      >
                        <PageText
                          key={page.id}
                          body={page.body}
                          active={typing}
                          attach={bind}
                          pick={excerpt}
                          resize={measure}
                          edit={(body, group) => {
                            const now = Date.now();
                            update(
                              { body, bodyTop: top },
                              !group || now - typedAt.current > 650,
                            );
                            typedAt.current = group ? now : 0;
                          }}
                        />
                      </div>
                    )}
                    {!doc && (
                      <>
                        {source ? (
                          <div className="backdrop">
                            <Viewer
                              src={source}
                              page={page.source!.num}
                              key={page.id}
                            />
                          </div>
                        ) : (
                          page.source && (
                            <div className="removed">
                              Source removed · annotations preserved
                            </div>
                          )
                        )}
                        {visible
                          .filter((m) => m.kind === "Text")
                          .map((m) => (
                            <TextBox
                              key={m.id}
                              m={m}
                              height={height - 5}
                              light={page.light}
                              active={selected === m.id && tool === "Text"}
                              attach={attach}
                              edit={alter}
                              pick={excerpt}
                            />
                          ))}
                        <svg
                          className="inkLayer"
                          viewBox={"0 0 " + W + " " + height}
                          aria-label="Writing canvas"
                        >
                          {visible
                            .filter((m) => m.kind !== "Text")
                            .map((m) => (
                              <Vector
                                key={m.id}
                                m={m}
                                light={page.light}
                                selected={m.id === selected}
                              />
                            ))}
                        </svg>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}
          {exists && (
            <section className="stack blockColumn">
              {compare && <small>Enhanced notes · original preserved</small>}
              {page.blocks.map((b) => (
                <InlineBlock
                  b={b}
                  key={b.id}
                  change={(next) =>
                    update({
                      blocks: next
                        ? page.blocks.map((x) => (x.id === b.id ? next : x))
                        : page.blocks.filter((x) => x.id !== b.id),
                    })
                  }
                />
              ))}
            </section>
          )}
        </div>
      </section>
      {studio && !full && (
        <ToolsPanel
          key={page.id}
          n={n}
          selected={!!chosen || !!quote}
          quote={context}
          add={add}
          convert={convert}
          close={() => rail(false)}
        />
      )}
      {pop && (
        <Popup title={pop} close={() => menu("")}>
          <div className="stack">
            {pop === "Note options" ? (
              <>
                <div onClick={() => menu("")}>
                  <NoteActions n={n} />
                </div>
                {demo && <button onClick={example}>Typed example</button>}
                <button onClick={() => go("My notebooks")}>My notebooks</button>
                <button
                  onClick={() => {
                    menu("");
                    open({ type: "sources" });
                  }}
                >
                  View sources
                </button>
                <small>
                  Pointer pressure depends on device support. Pan with the hand
                  tool or use two fingers to scroll outside the paper. No
                  guaranteed palm rejection.
                </small>
              </>
            ) : pop === "Delete page" ? (
              <>
                <p>Delete page {n.pos + 1} and its learning blocks?</p>
                <button className="danger" onClick={() => pageOp("delete")}>
                  Confirm deletion
                </button>
              </>
            ) : (
              <>
                <label>
                  Paper template
                  <select
                    value={page.paper}
                    onChange={(e) =>
                      update({ paper: e.target.value as Sheet["paper"] })
                    }
                  >
                    {["Blank", "Ruled", "Grid", "Dot grid"].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
                <label className="row">
                  <input
                    type="checkbox"
                    checked={page.light}
                    onChange={() => update({ light: !page.light })}
                  />
                  Light paper
                </label>
                <button className="primary" onClick={() => menu("")}>
                  Done
                </button>
              </>
            )}
          </div>
        </Popup>
      )}
    </div>
  );
}
