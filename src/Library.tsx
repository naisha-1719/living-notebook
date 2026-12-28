import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { get, set } from "idb-keyval";
import {
  BookOpen,
  BookPlus,
  Plus,
  Copy,
  FolderInput,
  Pencil,
  Trash2,
  X,
  NotebookPen,
  Files,
  Search,
  FilePen,
  FolderPlus,
  Ellipsis,
} from "lucide-react";
import {
  blank,
  uid,
  seed,
  syncCourses,
  newNote,
  notebookStore,
  matches,
  type Library,
  type Note,
  type Sheet,
} from "./paper";
import { courses, lectures, lecture, type Source } from "./data";
import { useApp } from "./context";
import { PageArt } from "./PageArt";
type Operation =
  | "New course"
  | "New notebook"
  | "Rename notebook"
  | "New note"
  | "Move note"
  | "Delete note"
  | "Rename note";
type Pop = { op: Operation; id?: string; course?: number; week?: number };
type LibraryAPI = {
  lib: Library;
  note: Note | undefined;
  bookOf: (n: Note) => Library["books"][number];
  show: (m: Pop) => void;
  visit: (n: Note) => void;
  change: (n: Note) => void;
  duplicate: (n: Note) => void;
  save: () => void;
  status: string;
  annotate: (src: Source, num: number) => void;
};
const LibraryContext = createContext<LibraryAPI>(null!);
export const useLibrary = () => useContext(LibraryContext);
export function LibraryProvider({ children }: { children: ReactNode }) {
  const [lib, put] = useState<Library | null>(null),
    [pop, show] = useState<Pop | null>(null),
    [status, say] = useState("Saved"),
    [failure, fail] = useState(false);
  const { go, toast, select, open } = useApp();
  const saving = useRef(0);
  useEffect(() => {
    get<Library>("v1", notebookStore)
      .then((data) => {
        const start = data || seed();
        syncCourses(start.custom);
        put(start);
        if (!data) save(start);
      })
      .catch(() => fail(true));
  }, []);
  function save(l: Library) {
    const version = ++saving.current;
    say("Saving…");
    set("v1", l, notebookStore)
      .then(() => {
        if (saving.current === version) say("Saved");
      })
      .catch(() => say("Save failed · check storage"));
  }
  if (!lib)
    return failure ? (
      <div className="box pad">
        Unable to open local notebooks. Allow browser storage and reload.{" "}
        <button onClick={() => location.reload()}>Retry</button>
      </div>
    ) : (
      <div className="boot">Opening notebooks…</div>
    );
  const current = lib,
    bookOf = (n: Note) => current.books.find((b) => b.id === n.book)!,
    note = current.notes.find((n) => n.id === current.active);
  function replace(changes: Partial<Library>) {
    const l = { ...current, ...changes };
    put(l);
    save(l);
  }
  function visit(n: Note, books = current.books) {
    const b = books.find((b) => b.id === n.book)!;
    replace({
      books,
      notes: [n, ...current.notes.filter((x) => x.id !== n.id)],
      active: n.id,
    });
    select(b.course, n.week);
    show(null);
    go("Note editor");
  }
  function change(n: Note) {
    replace({
      notes: current.notes.map((x) =>
        x.id === n.id ? { ...n, updated: Date.now() } : x,
      ),
    });
  }
  function duplicate(n: Note) {
    visit({ ...n, id: uid(), title: n.title + " · Copy", updated: Date.now() });
  }
  function annotate(src: Source, num: number) {
    const target = current.books.find((x) => x.course === src.course) || {
      id: uid(),
      course: src.course,
      name: courses[src.course].name,
    };
    const existing = current.notes.find((n) =>
      n.pages.some((p) => p.source?.id === src.id && p.source.num === num),
    );
    if (existing) {
      visit({
        ...existing,
        pos: existing.pages.findIndex(
          (p) => p.source?.id === src.id && p.source.num === num,
        ),
      });
      return;
    }
    const page: Sheet = {
      ...blank(),
      paper: "Blank",
      light: true,
      source: { id: src.id, num },
    };
    const n = newNote(
      target.id,
      src.name + " · p. " + num,
      src.week,
      lecture(src.course, src.week),
    );
    visit(
      { ...n, pages: [page] },
      current.books.includes(target)
        ? current.books
        : [...current.books, target],
    );
  }
  return (
    <LibraryContext.Provider
      value={{
        lib,
        note,
        bookOf,
        show,
        visit,
        change,
        duplicate,
        save: () => save(current),
        status,
        annotate,
      }}
    >
      {children}
      {pop && (
        <Manage
          key={pop.op}
          item={pop}
          close={() => show(null)}
          submit={(value, c, b, w, l) => {
            const old = current.notes.find((x) => x.id === pop.id);
            if (pop.op === "New course") {
              const custom = [...current.custom, value];
              syncCourses(custom);
              replace({ custom });
              select(courses.length - 1, 5);
              go("Course notebook");
            } else if (pop.op === "New notebook") {
              replace({
                books: [
                  { id: uid(), name: value, course: c },
                  ...current.books,
                ],
              });
              go("My notebooks");
            } else if (pop.op === "Rename notebook")
              replace({
                books: current.books.map((x) =>
                  x.id === pop.id ? { ...x, name: value } : x,
                ),
              });
            else if (pop.op === "Delete note") {
              const notes = current.notes.filter((n) => n.id !== pop.id);
              replace({ notes, active: notes[0]?.id || "" });
              go("My notebooks");
            } else if (pop.op === "Rename note" && old)
              change({ ...old, title: value });
            else {
              const book = current.books.find(
                (x) => x.id === b && x.course === c,
              ) || { name: courses[c].name, id: uid(), course: c };
              visit(
                old
                  ? { ...old, book: book.id, week: w, lecture: l }
                  : newNote(book.id, value, w, l),
                current.books.includes(book)
                  ? current.books
                  : [...current.books, book],
              );
            }
            show(null);
            open(null);
            toast(pop.op === "Delete note" ? "Note deleted" : "Saved");
          }}
        />
      )}
    </LibraryContext.Provider>
  );
}
export function Popup({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className="dialog manage"
      onCancel={close}
    >
      <div className="between">
        <h2>{title}</h2>
        <button className="icon" onClick={close} aria-label="Close">
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function Manage({
  item,
  close,
  submit,
}: {
  item: Pop;
  close: () => void;
  submit: (value: string, c: number, b: string, w: number, l: number) => void;
}) {
  const { lib, bookOf } = useLibrary(),
    { op, id } = item,
    old = lib.notes.find((n) => n.id === id),
    book = old ? bookOf(old) : lib.books.find((b) => b.id === id);
  const [c, course] = useState(item.course ?? book?.course ?? 0),
    [b, select] = useState(book?.id || ""),
    [w, week] = useState(item.week ?? old?.week ?? 5),
    [l, lesson] = useState(old?.lecture ?? lecture(c, w)),
    [value, type] = useState(
      op === "Rename notebook"
        ? book!.name
        : op === "Rename note"
          ? old!.title
          : "",
    );
  const list = lib.books.filter((x) => x.course === c),
    needs = op === "Move note" || op === "New note",
    remove = op === "Delete note";
  const invalid =
    op === "New course" &&
    courses.some((x) => x.name.toLowerCase() === value.trim().toLowerCase());
  return (
    <Popup title={op} close={close}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          submit(
            value.trim(),
            c,
            list.find((x) => x.id === b)?.id || list[0]?.id || "",
            w,
            l,
          );
        }}
      >
        {remove ? (
          <p>
            Delete “{old?.title}” and all its pages? This cannot be undone.
            Imported files and learning history stay in your workspace.
          </p>
        ) : (
          op !== "Move note" && (
            <label>
              Name
              <input
                autoFocus
                required
                maxLength={90}
                value={value}
                onChange={(e) => type(e.target.value)}
                placeholder={op === "New note" ? "Lecture title" : op}
              />
            </label>
          )
        )}
        {invalid && <small>Choose a different course name.</small>}
        {(needs || op === "New notebook") && (
          <label>
            Course
            <select
              value={c}
              onChange={(e) => {
                course(+e.target.value);
                lesson(lecture(+e.target.value, w) || w);
              }}
            >
              {courses.map((x, i) => (
                <option key={i} value={i}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {needs && (
          <>
            <label>
              Notebook
              <select
                value={list.find((x) => x.id === b)?.id || list[0]?.id || ""}
                onChange={(e) => select(e.target.value)}
              >
                {list.length ? (
                  list.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))
                ) : (
                  <option value="">Create a notebook for this course</option>
                )}
              </select>
            </label>
            <div className="row">
              <label>
                Week
                <input
                  type="number"
                  min={1}
                  required
                  max={52}
                  value={w || ""}
                  onChange={(e) => {
                    const x = +e.target.value;
                    week(x);
                    lesson(lecture(c, x) || x);
                  }}
                />
              </label>
              <label>
                Lecture
                <input
                  type="number"
                  min={1}
                  max={500}
                  required
                  value={l || ""}
                  onChange={(e) => lesson(+e.target.value)}
                />
              </label>
            </div>
          </>
        )}
        <button
          disabled={invalid || (!remove && op !== "Move note" && !value.trim())}
          className={remove ? "danger" : "primary"}
        >
          {remove
            ? "Delete permanently"
            : op.startsWith("New")
              ? "Create"
              : op === "Move note"
                ? "Move"
                : "Save"}
        </button>
      </form>
    </Popup>
  );
}
export function NoteActions({ n }: { n: Note }) {
  const { duplicate, show } = useLibrary();
  return (
    <div className="row noteActions">
      {(
        [
          ["Rename note", Pencil],
          ["Duplicate note", Copy],
          ["Move note", FolderInput],
          ["Delete note", Trash2],
        ] as const
      ).map(([op, I]) => (
        <button
          className="icon"
          key={op}
          title={op}
          aria-label={op}
          onClick={() =>
            op === "Duplicate note" ? duplicate(n) : show({ op, id: n.id })
          }
        >
          <I />
        </button>
      ))}
    </div>
  );
}
export function NoteLinks({
  query,
  course,
  week,
}: {
  query?: string;
  course?: number;
  week?: number;
}) {
  const { lib, visit, bookOf, show } = useLibrary();
  return (
    <>
      {lib.notes
        .filter((n) =>
          query !== undefined
            ? matches(n, query)
            : bookOf(n).course === course && n.week === week,
        )
        .map((n) => (
          <button className="listline" key={n.id} onClick={() => visit(n)}>
            <NotebookPen />
            {n.title}
            <small>Week {n.week}</small>
          </button>
        ))}
      {course !== undefined && (
        <button
          className="link"
          onClick={() => show({ op: "New note", course, week })}
        >
          <Plus />
          New note
        </button>
      )}
    </>
  );
}
export function LibraryView() {
  const { lib, visit, show } = useLibrary(),
    { open, go } = useApp(),
    [query, search] = useState("");
  return (
    <>
      <div className="title">
        <h1>My notebooks</h1>
        <div className="row">
          <button onClick={() => open({ type: "import", note: true })}>
            <Files />
            Import
          </button>
          <button onClick={() => show({ op: "New notebook" })}>
            <BookPlus />
            New notebook
          </button>
          <button className="primary" onClick={() => show({ op: "New note" })}>
            <Plus />
            New note
          </button>
        </div>
      </div>
      <div className="row librarySearch">
        <Search />
        <input
          type="search"
          aria-label="Search notes"
          placeholder="Search titles and typed notes"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <button onClick={() => go("Living Notes")}>
          Imported Living Notes
        </button>
      </div>
      {!lib.notes.some((n) => matches(n, query)) && (
        <p>
          {query
            ? "No matching notes."
            : "No notes yet. Create a note to begin."}
        </p>
      )}
      {lib.books.map((b) => {
        const notes = lib.notes.filter(
          (n) => n.book === b.id && matches(n, query),
        );
        if (query && !notes.length) return null;
        return (
          <section className="bookGroup box pad" key={b.id}>
            <div className="between">
              <div>
                <small>{courses[b.course].name}</small>
                <h2>{b.name}</h2>
              </div>
              <div className="row">
                <button
                  className="icon"
                  title="Rename notebook"
                  aria-label="Rename notebook"
                  onClick={() => show({ op: "Rename notebook", id: b.id })}
                >
                  <Pencil />
                </button>
                <button onClick={() => show({ op: "New note", id: b.id })}>
                  <Plus />
                  New note
                </button>
              </div>
            </div>
            {!notes.length && <small>No notes in this notebook.</small>}
            {notes.map((n) => (
              <div className="between noteRow" key={n.id}>
                <button className="plain" onClick={() => visit(n)}>
                  <PageArt page={n.pages[0]} />
                  <div>
                    {n.title}
                    <small>
                      Week {n.week} · Lecture {n.lecture} · {n.pages.length}{" "}
                      {n.pages.length === 1 ? "page" : "pages"}
                    </small>
                  </div>
                </button>
                <NoteActions n={n} />
              </div>
            ))}
          </section>
        );
      })}
    </>
  );
}
export function CourseTree() {
  const { go, select } = useApp(),
    { lib, visit, bookOf, show, note } = useLibrary();
  return (
    <div className="tree">
      <div className="between">
        <small>Semester 3</small>
        <button
          aria-label="New course"
          className="icon"
          title="New course"
          onClick={() => show({ op: "New course" })}
        >
          <FolderPlus />
        </button>
      </div>
      {courses.map((c, i) => {
        const notes = lib.notes.filter((n) => bookOf(n).course === i);
        const weeks = [
          ...new Set([
            ...(i === 0 ? [1, 2, 3, 4, 5, 6] : [5]),
            ...notes.map((n) => n.week),
          ]),
        ].sort((x, y) => x - y);
        return (
          <details key={i} open={!!note && bookOf(note).course === i}>
            <summary title={c.name}>{c.name}</summary>
            {weeks.map((w) => {
              const entries = notes.filter((n) => n.week === w);
              const nums = [
                ...new Set([
                  ...(w === 5 || (!i && w <= 6) ? [lecture(i, w)] : []),
                  ...entries.map((n) => n.lecture),
                ]),
              ];
              return (
                <details key={w} open={note?.week === w}>
                  <summary>
                    Week {w}
                    {!i && lectures[w - 1] ? " · " + lectures[w - 1][0] : ""}
                  </summary>
                  {nums.map((l) => (
                    <details key={l} open={note?.lecture === l}>
                      <summary>Lecture {l}</summary>
                      {entries
                        .filter((n) => n.lecture === l)
                        .map((n) => (
                          <button
                            key={n.id}
                            className={note === n ? "current" : ""}
                            onClick={() => visit(n)}
                          >
                            <FilePen />
                            {n.title}
                          </button>
                        ))}
                      {l === lecture(i, w) && (
                        <button
                          onClick={() => {
                            select(i, w);
                            go("Course notebook");
                          }}
                        >
                          <BookOpen />
                          Course material
                        </button>
                      )}
                    </details>
                  ))}
                </details>
              );
            })}
          </details>
        );
      })}
    </div>
  );
}
export function ContinueNote() {
  const { note: n, visit, show, bookOf } = useLibrary();
  return (
    <div className="continue">
      {n && (
        <button className="plain" onClick={() => visit(n)}>
          <PageArt page={n.pages[n.pos]} />
          <div>
            <small>
              Continue writing · {courses[bookOf(n).course].code} / Week{" "}
              {n.week}
            </small>
            <h2>{n.title}</h2>
            <small>
              {bookOf(n).name} · Page {n.pos + 1} of {n.pages.length}
            </small>
          </div>
        </button>
      )}
      <div className="row">
        {n && (
          <button className="primary" onClick={() => visit(n)}>
            <FilePen />
            Open note
          </button>
        )}
        <button onClick={() => show({ op: "New note" })}>
          <Plus />
          New note
        </button>
      </div>
    </div>
  );
}
