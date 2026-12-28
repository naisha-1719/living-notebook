import { useLibrary } from "./Library";
import { useState } from "react";
import {
  Check,
  Clock3,
  ChevronLeft,
  ChevronRight,
  FileText,
  Layers,
  CalendarPlus,
  BookOpen,
} from "lucide-react";
import { Citation, useApp } from "./context";
import { Lab, Question } from "./Activity";
import {
  cards,
  concepts,
  date,
  format,
  questions,
  review,
  sets,
  type Session,
  type Review,
} from "./data";
function Head({ title }: { title: string }) {
  const { go, select } = useApp();
  return (
    <div className="title">
      <div>
        <small>Machine Learning Foundations · Week 5 · Lecture 7</small>
        <h1>{title}</h1>
      </div>
      <button
        onClick={() => {
          select(0, 5);
          go("Course notebook");
        }}
      >
        <BookOpen />
        Course notebook
      </button>
    </div>
  );
}
function Launch({ studio = false }: { studio?: boolean }) {
  const { s, start, go } = useApp(),
    pending = s.session && !s.session.complete;
  const origin = studio ? "Studio" : "Weekly Practice";
  return (
    <div className="row">
      {pending && (
        <button className="primary" onClick={() => go("Practice session")}>
          Resume {s.session?.origin}
        </button>
      )}
      {(!pending || s.session?.origin !== origin) && (
        <button
          className="primary"
          onClick={() => start(sets[+studio], origin)}
        >
          {studio ? "Start quiz" : "Start practice"}
        </button>
      )}
      {pending && s.session?.origin !== origin && (
        <small>
          Starting a new set replaces the open set. Previous attempts stay in
          history.
        </small>
      )}
    </div>
  );
}
export function Practice() {
  const { s, go, open } = useApp(),
    doubts = s.reviews.filter((i) => !i.done && i.kind === "doubt");
  return (
    <>
      <Head title="Weekly Practice" />
      <div className="columns">
        <section className="box pad stack">
          <div className="between">
            <span className="tag">Week 5 · Prepared practice</span>
            <small>
              <Clock3 /> 6 min
            </small>
          </div>
          <h2>Gradient Descent</h2>
          <p>
            Use the gradient to decide which way to move and how far. Try each
            problem before opening the explanation.
          </p>
          <div>
            {[
              "Calculate a parameter update",
              "Choose a direction from the slope",
              "Transfer the rule to a new loss",
            ].map((t, i) => (
              <div className="listline" key={i}>
                <small>Q{i + 1}</small>
                {t}
              </div>
            ))}
          </div>
          <Launch />
          <small>
            No personal notes needed. Hints and direct views are recorded
            separately.
          </small>
        </section>
        <section className="stack">
          <div className="box pad stack">
            <h3>Course material</h3>
            <Citation page={1} />
            <Citation id="sheet" page={1} />
            <button onClick={() => open({ type: "import" })}>
              <FileText />
              Start from course material
            </button>
          </div>
          <div className="box pad stack">
            <h3>Open doubts</h3>
            {doubts.length
              ? doubts.map((x) => <span key={x.id}>{x.title}</span>)
              : "No open doubts."}
            <button onClick={() => go("Review queue")}>Review queue</button>
          </div>
        </section>
      </div>
      {s.sessions.length > 0 && (
        <div className="below">
          <h2>Last practice</h2>
          <Summary item={s.sessions[0]} />
        </div>
      )}
    </>
  );
}
function Summary({ item }: { item: Session }) {
  const { s, patch, go, start, toast } = useApp(),
    a = item.attempts,
    attempts = a.filter((x) => x.answer >= 0),
    independent = a.filter((x) => x.mode === "Independent");
  const missed = a.filter(
    (x) => x.mode !== "Independent" || x.answer !== questions[x.q].correct,
  );
  const next =
    sets[
      (sets.findIndex((ids) => ids.join() === item.ids.join()) + 1) %
        sets.length
    ];
  const score = (list: typeof a) =>
    list.length
      ? list.filter((x) => questions[x.q].correct === x.answer).length +
        " / " +
        list.length
      : "No attempts";
  const scheduled = s.reviews.some(
    (r) => !r.done && r.title.startsWith("Follow-up"),
  );
  function schedule() {
    const additions = s.intervals.map((d, i) =>
      review("Follow-up · " + questions[next[i]].title, "question", next[i], d),
    );
    patch({ reviews: [...additions, ...s.reviews] });
    toast("Three reviews scheduled");
  }
  return (
    <section className="box pad stack">
      <h2>Practice summary</h2>
      <div className="summary">
        {[
          ["Questions attempted", attempts.length + " / " + item.ids.length],
          ["First-attempt accuracy", score(attempts)],
          ["Independent accuracy", score(independent)],
          ["Hints used", a.filter((x) => x.hint).length],
          ["Answers viewed directly", a.length - attempts.length],
        ].map(([k, v]) => (
          <div className="between" key={k}>
            {k}
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <small>
        First submitted answer per question in this set, including hinted
        attempts. Direct views are excluded from accuracy.
      </small>
      <h3>Revisit</h3>
      <p>
        {missed.length
          ? missed.map((x) => questions[x.q].title).join(" · ")
          : "All answers correct without hints in this set. Try a different problem next."}
      </p>
      <div className="hint">
        Suggested next practice · {questions[next[0]].title}. Schedule one
        follow-up question for each interval.
      </div>
      <div className="row">
        <button className="primary" disabled={scheduled} onClick={schedule}>
          <CalendarPlus />
          {scheduled
            ? "Follow-ups scheduled"
            : "Schedule days " + s.intervals.join(", ")}
        </button>
        <button onClick={() => go("Review queue")}>Review queue</button>
        <button onClick={() => start(next, item.origin)}>
          Retry with different questions
        </button>
      </div>
    </section>
  );
}
export function Quiz() {
  const { s, patch, go } = useApp(),
    item = s.session;
  if (!item)
    return (
      <button onClick={() => go("Weekly Practice")}>Weekly Practice</button>
    );
  const { pos, attempts, ids } = item,
    done = pos + 1 === ids.length;
  function advance() {
    if (!item) return;
    if (done) {
      const completed = { ...item, complete: true };
      patch({ sessions: [completed, ...s.sessions], session: completed });
    } else patch({ session: { ...item, pos: pos + 1 } });
    window.scrollTo(0, 0);
  }
  return (
    <>
      <Head title={item.origin} />
      <div className="narrow">
        {item.complete ? (
          <Summary item={item} />
        ) : (
          <div className="box pad stack">
            <div className="between">
              <strong>
                Question {pos + 1} of {ids.length}
              </strong>
              <small>Gradient Descent</small>
            </div>
            <progress value={attempts.length} max={ids.length} />
            <Question
              id={ids[pos]}
              previous={attempts[pos]}
              origin={item.origin}
              session
              key={pos}
            />
            {attempts[pos] && (
              <button className="primary" onClick={advance}>
                {done ? "View results" : "Next question"}
              </button>
            )}
          </div>
        )}
      </div>
    </>
  );
}
function Flashcards() {
  const { s, patch } = useApp(),
    [index, move] = useState(0),
    [back, flip] = useState(false);
  function change(i: number) {
    move((i + cards.length) % cards.length);
    flip(false);
  }
  function mark(remember: boolean) {
    const rest = s.reviews.filter(
      (r) => r.kind !== "card" || r.index !== index || r.done,
    );
    patch({
      statuses: {
        ...s.statuses,
        [index]: remember ? "Remembered" : "For review",
      },
      reviews: remember
        ? rest
        : [review(cards[index][0], "card", index, s.intervals[0]), ...rest],
    });
  }
  return (
    <div className="box pad stack narrow">
      <div className="between">
        <small>
          Card {index + 1} of {cards.length} · {s.statuses[index] || "Unmarked"}
        </small>
        <Citation page={cards[index][2]} />
      </div>
      <button className="card" onClick={() => flip(!back)}>
        <small>{back ? "Answer" : "Prompt"}</small>
        {cards[index][+back]}
        <small>Tap to flip</small>
      </button>
      <div className="between">
        <button aria-label="Previous card" onClick={() => change(index - 1)}>
          <ChevronLeft />
        </button>
        <div className="row">
          <button onClick={() => mark(false)}>For review</button>
          <button className="primary" onClick={() => mark(true)}>
            <Check />
            Remembered
          </button>
        </div>
        <button aria-label="Next card" onClick={() => change(index + 1)}>
          <ChevronRight />
        </button>
      </div>
    </div>
  );
}
export function ConceptMap() {
  const [selected, pick] = useState(0);
  return (
    <div className="box pad narrow stack">
      <h3>How the concepts connect</h3>
      <svg
        className="map"
        viewBox="0 0 360 270"
        aria-label="Gradient descent concept map"
      >
        <path
          d="M90 48V98M90 141V188M270 141L90 188M270 48L90 48M180 212H198"
          stroke="#7b9291"
          strokeWidth="2"
          fill="none"
        />
        {[
          [90, 40],
          [90, 119],
          [270, 119],
          [90, 211],
          [270, 40],
          [270, 211],
        ].map(([x, y], i) => (
          <g
            key={i}
            role="button"
            tabIndex={0}
            aria-label={concepts[i][0]}
            onClick={() => pick(i)}
            onKeyDown={(e) => {
              if (["Enter", " "].includes(e.key)) {
                e.preventDefault();
                pick(i);
              }
            }}
          >
            <rect
              x={x - 82}
              y={y - 23}
              width="164"
              height="46"
              rx="9"
              fill={selected === i ? "#0a6358" : i % 2 ? "#eee8fc" : "#e1f2ec"}
            />
            <text
              fill={selected === i ? "white" : "#223633"}
              x={x}
              y={y + 5}
              textAnchor="middle"
            >
              {concepts[i][0]}
            </text>
          </g>
        ))}
      </svg>
      <div className="hint" aria-live="polite">
        <strong>{concepts[selected][0]}</strong>
        <p>{concepts[selected][1]}</p>
        <Citation page={concepts[selected][2]} />
      </div>
    </div>
  );
}
export function Studio() {
  const [tab, set] = useState(0);
  return (
    <>
      <Head title="Learning Studio" />
      <div className="tabs">
        {["Flashcards", "Quiz", "Concept map", "Visual explanation"].map(
          (t, i) => (
            <button key={t} aria-pressed={tab === i} onClick={() => set(i)}>
              {t}
            </button>
          ),
        )}
      </div>
      {tab === 0 ? (
        <Flashcards />
      ) : tab === 1 ? (
        <section className="box pad stack narrow">
          <Layers />
          <h2>Gradient Descent quiz</h2>
          <p>
            Three questions about step size, stationary points and curvature.
          </p>
          <Launch studio />
        </section>
      ) : tab === 2 ? (
        <ConceptMap />
      ) : (
        <Lab />
      )}
    </>
  );
}
function QueueRow({ item }: { item: Review }) {
  const { revise, updateReview, open } = useApp();
  return (
    <div className="queueItem">
      <div>
        <strong>{item.title}</strong>
        <small>
          {item.kind} · {format(item.due)}
        </small>
      </div>
      <div className="row">
        <button className="primary" onClick={() => revise(item)}>
          Start review
        </button>
        <button onClick={() => open({ type: "schedule", item })}>
          Reschedule
        </button>
        <button className="link" onClick={() => updateReview(item)}>
          Dismiss
        </button>
      </div>
    </div>
  );
}
export function Queue() {
  const { s, open, start } = useApp(),
    pending = s.reviews
      .filter((x) => !x.done)
      .sort((a, b) => a.due.localeCompare(b.due));
  const wrong = [
    ...new Set(
      s.history
        .filter((a) => a.answer >= 0 && questions[a.q].correct !== a.answer)
        .map((a) => a.q),
    ),
  ];
  return (
    <>
      <Head title="Review queue" />
      <div className="columns">
        <section className="stack">
          {["Due today", "Upcoming reviews"].map((t, i) => {
            const rows = pending.filter((r) => Number(r.due > date()) === i);
            return (
              <div className="box pad" key={t}>
                <h2>{t}</h2>
                {rows.length ? (
                  rows.map((x) => <QueueRow key={x.id} item={x} />)
                ) : (
                  <p>No reviews here.</p>
                )}
              </div>
            );
          })}
          <div className="box pad">
            <h2>Completed practice</h2>
            {!s.sessions.length && <p>No completed sets yet.</p>}
            {s.sessions.map((x, i) => (
              <details key={i}>
                <summary>
                  {x.origin} ·{" "}
                  {format(
                    new Date(x.attempts[0].time).toLocaleDateString("sv-SE"),
                  )}
                </summary>
                <Summary item={x} />
              </details>
            ))}
            {s.reviews
              .filter((x) => x.done)
              .map((x) => (
                <p key={x.id}>Reviewed · {x.title}</p>
              ))}
          </div>
        </section>
        <section className="stack">
          <div className="box pad stack">
            <h3>Saved doubts</h3>
            {pending
              .filter((x) => x.kind === "doubt")
              .map((x) => (
                <span key={x.id}>{x.title}</span>
              ))}
            <button onClick={() => open({ type: "doubt" })}>
              Save a doubt
            </button>
          </div>
          <div className="box pad">
            <h3>Previous mistakes</h3>
            {wrong.length ? (
              wrong.map((n) => (
                <button
                  key={n}
                  className="listline"
                  onClick={() => start([n], "Review")}
                >
                  {questions[n].title}
                  <ChevronRight />
                </button>
              ))
            ) : (
              <p>No incorrect submissions.</p>
            )}
          </div>
          <div className="box pad">
            <h3>Attempt history</h3>
            {!s.history.length && <p>Try a prediction or a quiz to begin.</p>}
            {s.history.map((x, i) => (
              <div className="history" key={i}>
                {questions[x.q].title}
                <small>
                  {x.origin} · {new Date(x.time).toLocaleDateString("en-GB")}
                </small>
                <small>
                  {x.mode}
                  {x.answer !== -1
                    ? questions[x.q].correct === x.answer
                      ? " · Correct"
                      : " · Incorrect"
                    : ""}
                </small>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
export function ReviewActivity() {
  const { lib, visit } = useLibrary();
  const { reviewing: r, updateReview, go, toast } = useApp(),
    [ready, set] = useState(false);
  if (!r) return null;
  if (r.noteId) {
    const note = lib.notes.find((n) => n.id === r.noteId);
    return (
      <section className="box pad narrow stack">
        <h2>{r.title}</h2>
        {r.quote && <blockquote>{r.quote}</blockquote>}
        {note ? (
          <button
            onClick={() =>
              visit({
                ...note,
                pos: Math.max(
                  0,
                  note.pages.findIndex((x) => x.id === r.pageId),
                ),
              })
            }
          >
            Open {note.title}
          </button>
        ) : (
          <small>Original note deleted.</small>
        )}
        <label>
          Recall the idea before checking your notes
          <textarea onChange={(e) => set(!!e.target.value.trim())} />
        </label>
        <button
          className="primary"
          disabled={!ready}
          onClick={() => {
            updateReview(r, { done: true });
            go("Review queue");
          }}
        >
          Complete review
        </button>
      </section>
    );
  }
  const q =
    r.kind === "question" ||
    (r.kind === "doubt" && r.title === "Why does divergence happen?");
  const content = r.kind === "concept" ? concepts[r.index] : cards[r.index];
  return (
    <>
      <Head title="Review" />
      <section className="narrow box pad stack">
        <h2>{r.title}</h2>
        {q ? (
          <Question id={r.index} origin="Review" after={() => set(true)} />
        ) : r.kind === "doubt" ? (
          <>
            <p>
              Compare your question with the lecture before marking it resolved.
              This demo cannot generate a custom answer.
            </p>
            <button onClick={() => set(true)}>I’ve reviewed my doubt</button>
          </>
        ) : (
          <>
            <p>
              {r.kind === "card"
                ? cards[r.index][0]
                : "What does the loss measure? Recall the Week 3 definition."}
            </p>
            {!ready ? (
              <button onClick={() => set(true)}>Check recall</button>
            ) : (
              <div className="hint">{content[1]}</div>
            )}
          </>
        )}
        <div className="row">
          Original source{" "}
          <Citation
            id={r.source}
            page={
              r.source === "notes"
                ? 1
                : q
                  ? questions[r.index].page
                  : r.kind === "doubt"
                    ? 1
                    : content[2]
            }
          />
        </div>
        <div className="row">
          <button
            className="primary"
            disabled={!ready}
            onClick={() => {
              updateReview(r, { done: true });
              go("Review queue");
              toast("Review complete");
            }}
          >
            Complete review
          </button>
          <button onClick={() => go("Review queue")}>Back to queue</button>
        </div>
      </section>
    </>
  );
}
export function Preferences() {
  const { s, open, patch, toast } = useApp(),
    [days, set] = useState(s.intervals);
  return (
    <>
      <div className="title">
        <h1>Settings</h1>
      </div>
      <div className="narrow stack">
        <section className="box pad stack">
          <h2>Learning preferences</h2>
          <label className="row">
            <input
              type="checkbox"
              checked={!!s.light}
              onChange={() => patch({ light: !s.light })}
            />
            Light mode
          </label>
          <small>Notebook paper has a separate colour setting.</small>
          <label>
            Example language
            <select
              value={s.language}
              onChange={(e) => patch({ language: e.target.value })}
            >
              <option>English</option>
              <option value="Tamil">Tamil + English</option>
            </select>
          </label>
          <div className="hint">
            The learning rate scales the gradient step.
            {s.language === "Tamil" && (
              <p lang="ta">
                Learning rate என்பது gradient அடியின் அளவை நிர்ணயிக்கிறது.
              </p>
            )}
          </div>
          <small>
            Prepared bilingual example and first weekly prompt for faculty
            review. Other lessons remain in English.
          </small>
          <label className="row">
            <input
              type="checkbox"
              checked={s.low}
              onChange={() => patch({ low: !s.low })}
            />{" "}
            Low-data mode
          </label>
          <small>
            Hide course artwork, reduce PDF rendering resolution and turn off
            transitions. Lessons and SVG graphs stay available.
          </small>
        </section>
        <section className="box pad stack">
          <h2>Review intervals</h2>
          <p>
            Days after practice. This example schedule applies to new
            follow-ups. Reminders stay inside the notebook.
          </p>
          <div className="daysInputs">
            {days.map((d, i) => (
              <label key={i}>
                Day {i + 1}
                <input
                  type="number"
                  value={d || ""}
                  min={1}
                  max={365}
                  onChange={(e) =>
                    set(days.map((v, j) => (i === j ? +e.target.value : v)))
                  }
                />
              </label>
            ))}
          </div>
          <button
            disabled={
              !days.every(
                (d, i) =>
                  Number.isInteger(d) && d > (days[i - 1] || 0) && d <= 365,
              )
            }
            onClick={() => {
              patch({ intervals: days });
              toast("Review intervals saved");
            }}
          >
            Save intervals
          </button>
        </section>
        <section className="box pad stack">
          <h2>Local data</h2>
          <p>
            One fictional student workspace for both journeys. Files and
            progress stay in this browser. No cloud sync or live AI. Sample
            activities and reviews are illustrative.
          </p>
          <p>
            Flagged feedback ·{" "}
            {s.flags.length
              ? s.flags.map((x) => questions[x].title).join(", ")
              : "None"}
          </p>
          <div className="row">
            <button onClick={() => open({ type: "sources" })}>
              Manage imported files
            </button>
            <button onClick={() => open({ type: "reset" })}>Reset demo</button>
          </div>
        </section>
      </div>
    </>
  );
}
