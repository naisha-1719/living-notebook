import { ContinueNote, NoteLinks, useLibrary } from "./Library";
import { useState } from "react";
import {
  FileUp,
  FolderOpen,
  ChevronRight,
  ChevronLeft,
  NotebookPen,
  ListChecks,
  BookOpenCheck,
  MessageCircleQuestion,
  Check,
  CalendarClock,
  PanelRight,
  Plus,
  Clock3,
  FileText,
} from "lucide-react";
import { courses, lectures, lecture, date, format } from "./data";
import { useApp } from "./context";
import { SourceList } from "./Sources";
export function Art({ n }: { n: number }) {
  const lines = Array.from({ length: 21 }, (_, i) => i);
  const mesh = (i: number, swap: boolean) =>
    Array.from({ length: 51 }, (_, j) => {
      let a = i / 10 - 1,
        b = j / 25 - 1,
        x = swap ? a : b,
        y = swap ? b : a;
      return [
        104 + 74 * x + 48 * y,
        56 +
          21 * y -
          10 * x -
          27 * Math.cos(x * 3 + y * 1.3) * Math.sin(y * 1.9 - 0.8),
      ].join(",");
    }).join(" ");
  return (
    <svg
      className="art"
      viewBox="0 0 210 90"
      fill="none"
      stroke="currentColor"
      strokeWidth=".95"
      aria-hidden="true"
    >
      {n === 0 &&
        lines.map((i) => (
          <g key={i}>
            <polyline points={mesh(i, false)} />
            <polyline points={mesh(i, true)} />
          </g>
        ))}
      {n === 1 &&
        lines.map((i) => (
          <polyline
            key={i}
            points={Array.from({ length: 90 }, (_, j) => {
              let x = j * 2.7 - 10;
              return [
                x,
                86 -
                  i * 0.8 -
                  (70 - 1.6 * i) *
                    Math.exp(-Math.pow((x - 88 - i * 2) / (28 + i * 0.45), 2)),
              ].join(",");
            }).join(" ")}
          />
        ))}
      {n === 2 &&
        [0, 1, 2].map((k) => (
          <g
            transform={"translate(" + (k * 68 - 12) + " " + (35 - k * 12) + ")"}
            key={k}
          >
            {lines.slice(0, 14).map((i) => (
              <path
                key={i}
                d={"M0 " + (i * 5 + 15) + " l34 -15 34 15 -34 15z"}
              />
            ))}
          </g>
        ))}
      {n === 3 &&
        lines.map((i) => (
          <g key={i} transform={"translate(" + i * 4.3 + " " + i * 0.75 + ")"}>
            <path d="M12 34 59 8 111 31 64 60Z M12 34v50l52 27 47-29V31M64 60v51" />
          </g>
        ))}
      {n === 4 &&
        lines.map((i) => (
          <g key={i}>
            <path
              d={
                "M-4 " + (10 + 3 * i) + " Q95 " + (83 + i) + " 225 " + (78 + i)
              }
            />
            <path
              d={
                "M-6 " + (93 + i) + " Q138 " + (78 - i) + " 220 " + (2 + i * 2)
              }
            />
          </g>
        ))}
    </svg>
  );
}
export function Catalog({ home = false }: { home?: boolean }) {
  const { show } = useLibrary();
  const { go, select, s } = useApp();
  return (
    <section className="catalog">
      {home ? (
        <div className="between">
          <h2>My courses</h2>
          <button className="link" onClick={() => go("My courses")}>
            View all <ChevronRight />
          </button>
        </div>
      ) : (
        <div className="title">
          <h1>My courses</h1>
          <button onClick={() => show({ op: "New course" })}>New course</button>
        </div>
      )}
      <div className="courses">
        {courses
          .slice(0, home ? 5 : undefined)
          .map(({ name, ink, paper, icon: Icon, code }, n) => (
            <button
              className="course"
              key={name}
              style={{ background: paper, color: ink }}
              onClick={() => {
                select(n, 5);
                go("Course notebook");
              }}
            >
              <div>
                <Icon />
                {code}
              </div>
              <strong>{name}</strong>
              {!s.low && <Art n={n % 5} />}
            </button>
          ))}
      </div>
      {!home && (
        <>
          <h2>Course files</h2>
          <SourceList all />
        </>
      )}
    </section>
  );
}
function Schedule() {
  const { s, revise, go } = useApp(),
    [day, set] = useState(0);
  const upcoming = s.reviews
    .filter((r) => !r.done && r.due > date(day))
    .sort((a, b) => a.due.localeCompare(b.due));
  const due = s.reviews.filter(
    (r) => !r.done && (day === 0 ? r.due <= date() : r.due === date(day)),
  );
  return (
    <section>
      <div className="between">
        <h2>Review schedule</h2>
        <button className="link" onClick={() => go("Review queue")}>
          Queue <ChevronRight />
        </button>
      </div>
      <div className="box calendar">
        <div className="between">
          <strong>
            {new Date(date(day) + "T12:00").toLocaleDateString("en-GB", {
              month: "long",
              year: "numeric",
            })}
          </strong>
          <div className="row">
            <button
              className="icon"
              aria-label="Previous week"
              disabled={day < 7}
              onClick={() => set(day - 7)}
            >
              <ChevronLeft />
            </button>
            <button
              className="icon"
              aria-label="Next week"
              onClick={() => set(day + 7)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
        <div className="days">
          {Array.from({ length: 7 }, (_, i) => {
            const d = day - (day % 7) + i,
              dt = new Date(date(d) + "T12:00");
            return (
              <button
                key={i}
                className={day === d ? "chosen" : ""}
                onClick={() => set(d)}
              >
                {dt
                  .toLocaleDateString("en-GB", { weekday: "short" })
                  .slice(0, 1)}
                <strong>{dt.getDate()}</strong>
                <i
                  className={
                    s.reviews.some((r) => !r.done && r.due === date(d))
                      ? "dot"
                      : ""
                  }
                />
              </button>
            );
          })}
        </div>
        <small>
          {day === 0 ? "Due today" : format(date(day))} · {due.length}{" "}
          {due.length === 1 ? "review" : "reviews"}
        </small>
        {due.slice(0, 2).map((i) => (
          <button
            className="plain reviewlink"
            key={i.id}
            onClick={() => revise(i)}
          >
            <CalendarClock />
            {i.title}
            <ChevronRight />
          </button>
        ))}
        {!due.length && <p>No reviews due.</p>}
        {upcoming.length > 0 && (
          <small>Next review · {format(upcoming[0].due)}</small>
        )}
      </div>
    </section>
  );
}
export function Home() {
  const { s, go, open, revise, select } = useApp();
  const doubt = s.reviews.find((x) => x.kind === "doubt" && !x.done),
    concept = s.reviews.find((x) => x.kind === "concept" && !x.done);
  const tasks = [
    {
      icon: NotebookPen,
      title: "Explore Gradient Descent notes",
      topic: "Machine Learning Foundations · Lecture 7",
      time: "5 min",
      fn: () => go("Living Notes"),
      done: s.created,
    },
    {
      icon: ListChecks,
      title: "Attempt Week 5 practice",
      topic: "Gradient Descent · 3 questions",
      time: "6 min",
      fn: () => go("Weekly Practice"),
      done: s.sessions.some((x) => x.origin === "Weekly Practice"),
    },
    {
      icon: BookOpenCheck,
      title: "Revisit loss functions",
      topic: "Machine Learning Foundations · Week 3",
      time: "3 min",
      fn: () => {
        if (concept) revise(concept);
        else {
          select(0, 3);
          go("Course notebook");
        }
      },
      done: !concept,
    },
    {
      icon: MessageCircleQuestion,
      title: "Review a saved doubt",
      topic: doubt?.title || "No open doubts",
      time: "2 min",
      fn: () => (doubt ? revise(doubt) : go("Review queue")),
      done: !doubt,
    },
  ];
  return (
    <>
      <div className="title">
        <h1>Semester dashboard</h1>
        <div className="row actions">
          <button onClick={() => open({ type: "import", note: true })}>
            <FileUp />
            Import my notes
          </button>
          <button onClick={() => open({ type: "import" })}>
            <FolderOpen />
            Start from course material
          </button>
        </div>
      </div>
      <ContinueNote />
      <Catalog home />
      <div className="today">
        <section>
          <div className="between">
            <h2>Today’s activities</h2>
            <small>{tasks.filter((t) => t.done).length} of 4 complete</small>
          </div>
          <div className="box">
            {tasks.map(({ icon: Icon, title, topic, time, fn, done }, i) => (
              <button key={title} onClick={fn} className="task">
                <i className={"tile tint" + i}>{done ? <Check /> : <Icon />}</i>
                <span>
                  <strong>{title}</strong>
                  <small>{topic}</small>
                </span>
                <small>
                  {done ? (
                    "Done"
                  ) : (
                    <>
                      <Clock3 />
                      {time}
                    </>
                  )}
                </small>
                <ChevronRight />
              </button>
            ))}
          </div>
        </section>
        <Schedule />
      </div>
      <div className="demo">
        <small>Demo data · Week 5, Lecture 7</small>
        <button
          className="link"
          onClick={() => {
            select(0, 5);
            go("Course notebook");
          }}
        >
          Open Machine Learning demo <ChevronRight />
        </button>
      </div>
    </>
  );
}
export function Notebook() {
  const { s, course, week, select, go, open, patch } = useApp(),
    [panel, show] = useState(true);
  const c = courses[course],
    ml = course === 0,
    demo = ml && week === 5,
    k = course + "-" + week;
  return (
    <>
      <div className="title">
        <h1>{c.name}</h1>
        <button onClick={() => show(!panel)}>
          <PanelRight />
          {panel ? "Hide" : "Show"} sources
        </button>
      </div>
      {ml && (
        <div className="tabs">
          {lectures.map(([name], i) => (
            <button
              key={name}
              aria-pressed={week === i + 1}
              title={name}
              onClick={() => select(0, i + 1)}
            >
              Week {i + 1}
            </button>
          ))}
        </div>
      )}
      <div className={panel ? "columns" : ""}>
        <section className="stack">
          <div className="box pad">
            <small>
              Week {week} · Lecture {lecture(course, week)} ·{" "}
              {ml ? "Prepared lesson" : "Course preview"}
            </small>
            <h2>{ml ? lectures[week - 1][0] : c.topic}</h2>
            <p>{ml ? lectures[week - 1][1] : c.text}</p>
            {demo && (
              <div className="row">
                <button className="primary" onClick={() => go("Living Notes")}>
                  <NotebookPen />
                  Living Notes
                </button>
                <button onClick={() => go("Weekly Practice")}>
                  <ListChecks />
                  Weekly Practice
                </button>
                <button onClick={() => go("Learning Studio")}>
                  Learning Studio
                </button>
              </div>
            )}
            <NoteLinks course={course} week={week} />
            <label>
              My lecture notes
              <textarea
                placeholder="Add your own notes…"
                value={s.annotations[k] || ""}
                onChange={(e) =>
                  patch({
                    annotations: { ...s.annotations, [k]: e.target.value },
                  })
                }
              />
            </label>
            <small>Saved in this browser</small>
          </div>
          {ml && (
            <div className="box pad">
              <h3>Lecture timeline</h3>
              {lectures.map(([name], i) => (
                <button
                  className="listline"
                  key={name}
                  onClick={() => select(0, i + 1)}
                >
                  <small>Week {i + 1}</small>
                  {name}
                  <ChevronRight />
                </button>
              ))}
            </div>
          )}
        </section>
        {panel && (
          <section className="stack">
            <div className="box pad">
              <div className="between">
                <h3>Sources</h3>
                <button
                  className="icon"
                  aria-label="Import file"
                  onClick={() => open({ type: "import", page: week })}
                >
                  <Plus />
                </button>
              </div>
              <SourceList />
            </div>
            {demo && (
              <div className="box pad">
                <h3>Learning history</h3>
                <p>{s.sessions.length} practice sets completed</p>
                <p>
                  {s.session && !s.session.complete
                    ? "Practice in progress"
                    : s.sessions.length
                      ? "Next set available"
                      : "Week 5 practice pending"}
                </p>
                <h3>Saved questions</h3>
                {s.reviews
                  .filter((x) => x.kind === "doubt" && !x.done)
                  .map((x) => (
                    <button
                      className="listline"
                      key={x.id}
                      onClick={() => go("Review queue")}
                    >
                      <FileText />
                      {x.title}
                    </button>
                  ))}
                <button
                  className="link"
                  onClick={() => open({ type: "doubt" })}
                >
                  Save a doubt
                </button>
              </div>
            )}
          </section>
        )}
      </div>
    </>
  );
}
