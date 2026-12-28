import { useEffect, useRef, useState } from "react";
import { get, set, del, clear, createStore } from "idb-keyval";
import {
  FileText,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  Upload,
  Plus,
} from "lucide-react";
import {
  courses,
  lectures,
  lecture,
  review,
  date,
  key,
  samples,
  initial,
  type Source,
} from "./data";
import { useApp, pages, type Modal } from "./context";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { useLibrary, NoteLinks } from "./Library";
import { notebookStore } from "./paper";
const files = createStore("living-notebook-v1", "files");
export function Viewer({
  src,
  page = 1,
  file,
}: {
  src: Source;
  page?: number;
  file?: File;
}) {
  const { s } = useApp(),
    [num, turn] = useState(page),
    [total, count] = useState(0),
    [url, link] = useState(""),
    [image, pic] = useState(false),
    [status, say] = useState("Opening document…"),
    [zoom, grow] = useState(1);
  const ref = useRef<HTMLCanvasElement>(null);
  const { annotate } = useLibrary();
  const sample = !!src.path && !file;
  const preview =
    "./" +
    src.path?.replace(".pdf", "") +
    "-" +
    num +
    "-" +
    (s.low ? 1 : 2) +
    ".webp";
  useEffect(() => {
    if (sample) {
      link("./" + src.path);
      count(src.id === "slides" ? 5 : 1);
      say("");
      return;
    }
    let active = true,
      blob = "",
      destroy = () => {};
    async function load() {
      say("Opening document…");
      const data: File | undefined =
        file || (!src.path ? await get(src.id, files) : undefined);
      if (!active) return;
      const path = src.path
        ? "./" + src.path
        : data
          ? (blob = URL.createObjectURL(data))
          : "";
      if (!path) throw Error();
      link(path);
      if (data?.type.startsWith("image/")) {
        pic(true);
        say("");
        return;
      }
      const pdf = await import("pdfjs-dist");
      pdf.GlobalWorkerOptions.workerSrc = worker;
      if (!active) return;
      const task = pdf.getDocument({
        url: path,
        isEvalSupported: false,
        useSystemFonts: true,
      });
      destroy = () => {
        void task.destroy();
      };
      const doc = await task.promise;
      if (!active) return;
      count(doc.numPages);
      const p = await doc.getPage(num);
      if (!active || !ref.current) return;
      const viewport = p.getViewport({
        scale: (s.low ? 640 : 1300) / p.getViewport({ scale: 1 }).width,
      });
      const c = ref.current;
      c.height = viewport.height;
      c.width = viewport.width;
      await p.render({ canvas: c, viewport }).promise;
      if (active) say("");
    }
    load().catch(() => {
      if (active)
        say(
          "Can’t preview this file. Try a readable, unprotected PDF or image.",
        );
    });
    return () => {
      active = false;
      destroy();
      if (blob) URL.revokeObjectURL(blob);
    };
  }, [num, file, src.id, s.low]);
  return (
    <div className="viewer">
      <div className="between">
        <div className="row">
          {total > 1 && (
            <button
              className="icon"
              aria-label="Previous page"
              disabled={num <= 1}
              onClick={() => turn(num - 1)}
            >
              <ChevronLeft />
            </button>
          )}
          <small>
            {image ? "Image" : "Page " + num + (total ? " of " + total : "")}
          </small>
          {total > 1 && (
            <button
              className="icon"
              aria-label="Next page"
              disabled={num >= total}
              onClick={() => turn(num + 1)}
            >
              <ChevronRight />
            </button>
          )}
        </div>
        <div className="row">
          <button className="link" onClick={() => grow(zoom === 1 ? 1.7 : 1)}>
            {zoom === 1 ? "Zoom" : "Fit"}
          </button>
          {!file && s.sources.some((x) => x.id === src.id) && (
            <button className="link" onClick={() => annotate(src, num)}>
              Annotate
            </button>
          )}
          {url && (
            <a className="link" download={src.name} href={url}>
              <Download />
              Download
            </a>
          )}
        </div>
      </div>
      {status && <p role="status">{status}</p>}
      <div className="paper">
        {sample || image ? (
          <img
            style={{ width: zoom * 100 + "%" }}
            src={sample ? preview : url}
            alt={src.name + " page " + num}
            onError={() => say("Unable to display page. Try the download.")}
          />
        ) : (
          <canvas
            ref={ref}
            style={{ width: zoom * 100 + "%" }}
            aria-label={src.name + " page " + num}
          />
        )}
      </div>
    </div>
  );
}
export function SourceList({ all = false }: { all?: boolean }) {
  const { s, patch, open, course, week } = useApp();
  const list = s.sources.filter(
    (f) => all || (f.course === course && f.week === week),
  );
  return (
    <div>
      <small>Checked files are active references.</small>
      {list.map((f) => (
        <div className="source" key={f.id}>
          <input
            type="checkbox"
            aria-label={"Select " + f.name}
            checked={f.selected}
            onChange={() =>
              patch({
                sources: s.sources.map((x) =>
                  x.id === f.id ? { ...x, selected: !x.selected } : x,
                ),
              })
            }
          />
          <button
            className="plain"
            onClick={() => open({ type: "source", src: f })}
          >
            {f.name}
            <small>
              {courses[f.course].code} · Week {f.week} ·{" "}
              {f.note ? "My notes" : "Course material"}
              {!f.path ? " · Local" : ""}
            </small>
          </button>
          <button
            className="icon"
            aria-label={"Remove " + f.name}
            onClick={() => open({ type: "remove", src: f })}
          >
            <Trash2 />
          </button>
        </div>
      ))}
      {!list.length && <p>No files here yet.</p>}
      <button
        className="link"
        onClick={() => open({ type: "import", page: all ? undefined : week })}
      >
        <Plus />
        Add source
      </button>
    </div>
  );
}
function Import({ modal }: { modal: Modal }) {
  const { s, patch, go, select, toast, course } = useApp();
  const [note, kind] = useState(!!modal.note),
    [file, upload] = useState<File>(),
    [c, setC] = useState(modal.page ? course : 0),
    [w, setW] = useState(modal.page || 5),
    [channel, pick] = useState("Google Classroom"),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const sample = samples[+note],
    prepared = !file && !c && w === 5;
  async function submit() {
    wait(true);
    fail("");
    try {
      const src = file
        ? {
            id: crypto.randomUUID(),
            name: file.name,
            course: c,
            week: w,
            note,
            selected: true,
          }
        : sample;
      if (file) await set(src.id, file, files);
      else await new Promise((r) => setTimeout(r, 480));
      patch({
        sources: [src, ...s.sources.filter((x) => x.id !== src.id)],
        ...(prepared && note ? { imported: true } : {}),
      });
      select(c, w);
      toast("Imported into " + courses[c].code + " · Week " + w);
      go(file ? "Course notebook" : note ? "Living Notes" : "Weekly Practice");
    } catch {
      fail(
        "Storage unavailable. Free space or allow browser storage and retry.",
      );
      wait(false);
    }
  }
  return (
    <div className="import">
      <section className="stack">
        <div className="tabs">
          <button aria-pressed={note} onClick={() => kind(true)}>
            My notes
          </button>
          <button aria-pressed={!note} onClick={() => kind(false)}>
            Course material
          </button>
        </div>
        <button
          className={"filepick " + (prepared ? "selected" : "")}
          onClick={() => {
            upload(undefined);
            setC(0);
            setW(5);
            fail("");
          }}
        >
          <FileText />
          <span>
            {sample.name}
            <small>Prepared demo · {note ? "Govind" : "Vivek"}</small>
          </span>
        </button>
        {!note && !file && (
          <label>
            Example channel · simulated
            <select value={channel} onChange={(e) => pick(e.target.value)}>
              {["Google Classroom", "Google Drive", "WhatsApp-shared PDF"].map(
                (x) => (
                  <option key={x}>{x}</option>
                ),
              )}
            </select>
            <small>
              Same sample from {channel}. No account or messages accessed.
            </small>
          </label>
        )}
        <label className={"filepick " + (file ? "selected" : "")}>
          <Upload />
          {file?.name || "Upload local file"}
          <input
            type="file"
            accept="application/pdf,image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (
                ![
                  "application/pdf",
                  "image/png",
                  "image/jpeg",
                  "image/webp",
                ].includes(f.type) ||
                f.size > 20 * 1024 * 1024 ||
                !f.size
              ) {
                fail("Choose a PDF, PNG, JPG or WebP up to 20 MB.");
                upload(undefined);
              } else {
                upload(f);
                fail("");
              }
              e.target.value = "";
            }}
          />
        </label>
        <small>
          PDF, PNG, JPG or WebP · 20 MB max. Local files are stored for viewing
          only. Enhancements and practice are pre-generated for the samples.
        </small>
        <label>
          Course
          <select
            disabled={prepared}
            value={c}
            onChange={(e) => {
              setC(+e.target.value);
              setW(5);
            }}
          >
            {courses.map((x, i) => (
              <option value={i} key={i}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Lecture
          <select
            disabled={prepared}
            value={w}
            onChange={(e) => setW(+e.target.value)}
          >
            {lectures.map(([name], i) =>
              !c || i === 4 ? (
                <option value={i + 1} key={i}>
                  Week {i + 1} · Lecture {lecture(c, i + 1)} ·{" "}
                  {c ? courses[c].topic : name}
                </option>
              ) : null,
            )}
          </select>
        </label>
        {error && <p role="alert">{error}</p>}
        <button
          disabled={busy || (!file && !prepared) || !!error}
          className="primary"
          onClick={submit}
        >
          {busy ? "Importing…" : "Confirm import"}
        </button>
      </section>
      <section>
        {file || prepared ? (
          <Viewer
            key={file?.name || sample.id}
            src={file ? { ...sample, name: file.name } : sample}
            file={file}
          />
        ) : (
          <p>Choose a local file for this lecture or select the Week 5 demo.</p>
        )}
      </section>
    </div>
  );
}
export function Dialogs({ modal: m }: { modal: Modal }) {
  const { s, patch, open, go, select, updateReview, toast } = useApp();
  const ref = useRef<HTMLDialogElement>(null),
    [value, input] = useState(""),
    [due, setDate] = useState(date(s.intervals[0])),
    [err, error] = useState("");
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  const match = (x: string) => x.toLowerCase().includes(value.toLowerCase()),
    close = () => open(null);
  const titles = {
    search: "Search notebook",
    reset: "Reset demo?",
    source: m.src?.name,
    remove: "Remove source?",
    import: m.note ? "Import my notes" : "Start from course material",
    schedule: "Schedule review",
    doubt: "Save a doubt",
    sources: "Manage sources",
  };
  async function remove() {
    try {
      if (m.type === "reset") {
        await clear(files);
        await clear(notebookStore);
        localStorage.setItem(key, JSON.stringify(initial()));
        location.reload();
        return;
      }
      const id = m.src!.id;
      if (!m.src?.path) await del(id, files);
      patch({
        sources: s.sources.filter((x) => x.id !== id),
        ...(id === "notes" ? { imported: false } : {}),
      });
      close();
      toast("Removed from sources");
    } catch {
      error(
        "Unable to clear browser storage. Check storage permissions and retry.",
      );
    }
  }
  return (
    <dialog
      className={"dialog " + m.type}
      ref={ref}
      onCancel={close}
      aria-labelledby="dialogtitle"
    >
      <div className="between">
        <h2 id="dialogtitle">{titles[m.type]}</h2>
        <button className="icon" onClick={close} aria-label="Close">
          <X />
        </button>
      </div>
      {m.type === "import" && <Import modal={m} />}
      {m.type === "source" && <Viewer src={m.src!} page={m.page} />}
      {m.type === "sources" && <SourceList all />}
      {m.type === "search" && (
        <>
          <input
            autoFocus
            aria-label="Search"
            placeholder="Find a lecture, course, file or activity"
            value={value}
            onChange={(e) => input(e.target.value)}
          />
          <NoteLinks query={value} />
          {pages
            .slice(0, 7)
            .filter(match)
            .map((p) => (
              <button className="listline" key={p} onClick={() => go(p)}>
                {p}
              </button>
            ))}
          {courses.map(
            (x, i) =>
              match(x.name) && (
                <button
                  className="listline"
                  key={i}
                  onClick={() => {
                    select(i, 5);
                    go("Course notebook");
                  }}
                >
                  {x.name}
                </button>
              ),
          )}
          {lectures.map(
            ([name], i) =>
              match(name) && (
                <button
                  key={name}
                  className="listline"
                  onClick={() => {
                    select(0, i + 1);
                    go("Course notebook");
                  }}
                >
                  Week {i + 1} · {name}
                </button>
              ),
          )}
          {s.sources
            .filter((x) => match(x.name))
            .map((x) => (
              <button
                className="listline"
                key={x.id}
                onClick={() => open({ type: "source", src: x })}
              >
                {x.name}
              </button>
            ))}
          <small>End of results</small>
        </>
      )}
      {(m.type === "remove" || m.type === "reset") && (
        <>
          <p>
            {m.type === "reset"
              ? "Delete all local notebooks, drawings, imports, edited notes, attempts, reviews and preferences in this browser and restore the fictional sample data?"
              : "Remove " +
                m.src?.name +
                " from this notebook? Saved learning history will remain. Local file copies will be deleted."}
          </p>
          <div className="row">
            <button onClick={close}>Cancel</button>
            <button className="danger" onClick={remove}>
              {m.type === "reset" ? "Reset demo" : "Remove source"}
            </button>
          </div>
        </>
      )}
      {m.type === "schedule" && (
        <div className="stack">
          <p>{m.item?.title}</p>
          <div className="row">
            {s.intervals.map((i) => (
              <button
                key={i}
                aria-pressed={due === date(i)}
                onClick={() => setDate(date(i))}
              >
                Day {i}
              </button>
            ))}
          </div>
          <label>
            Review date
            <input
              type="date"
              min={date()}
              value={due}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <button
            className="primary"
            disabled={due < date()}
            onClick={() => {
              updateReview(m.item!, { due });
              close();
              toast("Review rescheduled");
            }}
          >
            Save date
          </button>
        </div>
      )}
      {m.type === "doubt" && (
        <div className="stack">
          <label>
            Lecture 7 · Gradient Descent
            <textarea
              autoFocus
              maxLength={300}
              value={value}
              onChange={(e) => input(e.target.value)}
            />
          </label>
          <button
            className="primary"
            disabled={!value.trim()}
            onClick={() => {
              patch({
                reviews: [review(value.trim(), "doubt", 6), ...s.reviews],
              });
              close();
              toast("Saved to review queue");
            }}
          >
            Save doubt
          </button>
        </div>
      )}
      {err && <p role="alert">{err}</p>}
    </dialog>
  );
}
