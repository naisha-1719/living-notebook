import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  LibraryBig,
  NotebookPen,
  ListChecks,
  PanelsTopLeft,
  History,
  Settings,
  PanelLeft,
  Search,
  Bell,
  RotateCcw,
  GraduationCap,
  ChevronRight,
  Menu,
  X,
  UserRound,
  CalendarDays,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/manrope";
import "katex/dist/katex.min.css";
import "./style.css";
import {
  read,
  key,
  review,
  date,
  questions,
  type State,
  type Review,
  type Attempt,
} from "./data";
import { Context, pages, type Page, type Modal } from "./context";
import { Home, Catalog, Notebook } from "./Dashboard";
import { Dialogs } from "./Sources";
import { Notes } from "./Notes";
import {
  Practice,
  Quiz,
  Studio,
  Queue,
  ReviewActivity,
  Preferences,
} from "./Learning";
const icons = [
  LayoutDashboard,
  LibraryBig,
  NotebookPen,
  ListChecks,
  PanelsTopLeft,
  History,
  Settings,
];
function App() {
  const [s, set] = useState(read),
    [page, setPage] = useState<Page>(pages[0]),
    [modal, open] = useState<Modal | null>(null),
    [drawer, toggle] = useState(false),
    [slim, collapse] = useState(false),
    [message, toast] = useState(""),
    [reviewing, setReview] = useState<Review | null>(null),
    [[course, week], choose] = useState([0, 5]),
    [error, fail] = useState(false);
  const main = useRef<HTMLElement>(null);
  const patch = (o: Partial<State>) => set((old) => ({ ...old, ...o }));
  const select = (c: number, w: number) => choose([c, w]);
  function go(p: Page) {
    setPage(p);
    open(null);
    toggle(false);
    window.scrollTo(0, 0);
    requestAnimationFrame(() => main.current?.focus({ preventScroll: true }));
  }
  function start(ids: number[], origin: string) {
    patch({ session: { ids, pos: 0, attempts: [], complete: false, origin } });
    go("Practice session");
  }
  function record(a: Attempt, session = false) {
    const q = questions[a.q],
      needs = a.answer !== q.correct || a.mode !== "Independent";
    const existing = s.reviews.some(
      (x) => x.kind === "question" && x.index === a.q && !x.done,
    );
    patch({
      history: [a, ...s.history],
      reviews:
        needs && !existing
          ? [review(q.title, "question", a.q, s.intervals[0]), ...s.reviews]
          : s.reviews,
      ...(session && s.session
        ? { session: { ...s.session, attempts: [...s.session.attempts, a] } }
        : {}),
    });
  }
  function revise(item: Review) {
    setReview(item);
    go("Review activity");
  }
  function updateReview(i: Review, changes?: Partial<Review>) {
    patch({
      reviews: changes
        ? s.reviews.map((x) => (x.id === i.id ? { ...x, ...changes } : x))
        : s.reviews.filter((x) => x.id !== i.id),
    });
  }
  function cite(p: number, id = "slides") {
    const src = s.sources.find((x) => x.id === id);
    if (src) open({ type: "source", src, page: p });
    else toast("Source removed. Reset demo to restore prepared files.");
  }
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(s));
    } catch {
      fail(true);
    }
  }, [s]);
  useEffect(() => {
    const t = setTimeout(() => toast(""), 3000);
    return () => clearTimeout(t);
  }, [message]);
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key === "k" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        open({ type: "search" });
      }
      if (e.key === "Escape") toggle(false);
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  const index = pages.indexOf(page),
    active = [
      0,
      1,
      2,
      3,
      4,
      5,
      6,
      1,
      s.session?.origin === "Studio" ? 4 : 3,
      5,
    ][index];
  const due = s.reviews.filter((i) => !i.done && i.due <= date()).length;
  const nav = (n: number, mobile = false) => {
    const Icon = icons[n];
    return (
      <button
        key={n}
        className={active === n ? "active" : ""}
        aria-current={active === n ? "page" : undefined}
        aria-label={mobile ? undefined : pages[n]}
        title={pages[n]}
        onClick={() => go(pages[n])}
      >
        <Icon />
        <span>
          {mobile
            ? ["Home", "", "Notes", "Practice", "Studio", "Review"][n]
            : pages[n]}
        </span>
        {n === 5 && due > 0 && !mobile && <b className="badge">{due}</b>}
      </button>
    );
  };
  const Screen = [
    Home,
    Catalog,
    Notes,
    Practice,
    Studio,
    Queue,
    Preferences,
    Notebook,
    Quiz,
    ReviewActivity,
  ][index];
  return (
    <Context.Provider
      value={{
        s,
        patch,
        go,
        open,
        toast,
        course,
        week,
        select,
        start,
        record,
        reviewing,
        revise,
        updateReview,
        cite,
      }}
    >
      <div
        className={
          "app " +
          (slim ? "slim " : "") +
          (drawer ? "drawer " : "") +
          (s.low ? "low" : "")
        }
      >
        {drawer && (
          <button
            className="scrim"
            onClick={() => toggle(false)}
            aria-label="Close navigation"
          />
        )}
        <aside>
          <button className="brand" onClick={() => go(pages[0])}>
            <img width="38" height="38" alt="" src="./book.svg" />
            <span>
              <small>Gemini</small>Living Notebook
            </span>
          </button>
          <button
            className="icon closeMenu"
            aria-label="Close menu"
            onClick={() => toggle(false)}
          >
            <X />
          </button>
          <nav>
            <small>Workspace</small>
            {[0, 1, 2, 3, 4, 5].map((n) => nav(n))}
          </nav>
          <nav className="bottom">
            {nav(6)}
            <button title="Reset demo" onClick={() => open({ type: "reset" })}>
              <RotateCcw />
              <span>Reset demo</span>
            </button>
          </nav>
          <div className="disclosure">
            Independent student prototype — proposed Gemini Notebook features
          </div>
        </aside>
        <div className="workspace">
          <header>
            <button
              className="icon desktop"
              aria-label="Toggle sidebar"
              onClick={() => collapse(!slim)}
            >
              <PanelLeft />
            </button>
            <button
              className="icon mobile"
              aria-label="Open navigation"
              onClick={() => toggle(true)}
            >
              <Menu />
            </button>
            <div className="crumb">
              <GraduationCap />
              Semester 3 <ChevronRight size={15} />
              <span>{index === 0 ? "Dashboard" : page}</span>
            </div>
            <button
              className="search"
              aria-label="Search notebook"
              onClick={() => open({ type: "search" })}
            >
              <Search />
              <span>Search notebook</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button
              className="icon bell"
              aria-label="Reviews due"
              onClick={() => go(pages[5])}
            >
              <Bell />
              {due > 0 && <i />}
            </button>
            <button
              className="avatar"
              aria-label="Demo student settings"
              onClick={() => go(pages[6])}
            >
              <UserRound />
            </button>
          </header>
          <main ref={main} tabIndex={-1}>
            {error && (
              <p role="alert">
                Storage unavailable. Changes will last only in this tab.
              </p>
            )}
            {index === 0 && (
              <div className="date">
                <CalendarDays />
                {new Date().toLocaleDateString("en-GB", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </div>
            )}
            <Screen key={page} />
            <footer>
              Independent student prototype — proposed Gemini Notebook features
            </footer>
          </main>
        </div>
        <nav className="mobileNav">
          {[0, 2, 3, 4, 5].map((n) => nav(n, true))}
        </nav>
        {modal && <Dialogs key={modal.type} modal={modal} />}
        {message && (
          <div role="status" className="toast">
            {message}
          </div>
        )}
      </div>
    </Context.Provider>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
