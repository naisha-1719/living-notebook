import { useState } from "react";
import { documentText } from "./paper";
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Check,
  Trash2,
  Lightbulb,
  ChartSpline,
  Workflow,
  Layers,
  ListChecks,
  ClipboardList,
  MessageCircleQuestion,
  CalendarPlus,
  FileText,
  PanelRightClose,
  NotebookPen,
  CaseSensitive,
  BookMarked,
  Plus,
} from "lucide-react";
import { cards, concepts, date, review, type Attempt } from "./data";
import { Citation, useApp } from "./context";
import { Popup, useLibrary } from "./Library";
import { Lab, Question } from "./Activity";
import { ConceptMap } from "./Learning";
import { uid, type Note, type Block, type Action } from "./paper";
import { plain } from "./PageArt";
import katex from "katex";
const simple = [
  "Loss is a score you try to make smaller. Squaring θ makes the score smallest at zero.",
  "The gradient is a local uphill sign. For θ² it points right when θ is positive.",
  "The learning rate acts like a volume knob for the step. A larger rate scales the same gradient more.",
  "Compute the slope, scale it by α, then subtract that amount from the old parameter.",
  "Optimisation searches for better parameter values by comparing losses.",
  "Track the distance from zero after each step. Does the gap get smaller?",
];
const examples = [
  "Both −3 and 3 have loss 9. Only θ = 0 gives zero loss.",
  "At θ = −2, the derivative is −4. Subtracting a small multiple of it moves θ to the right.",
  "At θ = 1 a rate of 0.2 makes a step of length 0.4. Halving the rate halves that step.",
  "With θ = 3 and α = 0.1, the gradient is 6. The next parameter is 3 − 0.6 = 2.4.",
  "Reducing |θ| from 3 to 2 decreases J from 9 to 4.",
  "With α = 0.25, the factor is 0.5. Starting at 2 gives 1, then 0.5, then 0.25.",
];
export function topic(t: string, fallback: number) {
  if (/diverg|converg|overshoot|settle|flip sign|1\.1/i.test(t)) return 5;
  if (/update|next|θ₁|subtract/i.test(t)) return 3;
  if (/learning rate|α|step size|alpha/i.test(t)) return 2;
  if (/slope|gradient|derivative/i.test(t)) return 1;
  if (/loss|J\(/i.test(t)) return 0;
  if (/minimi|optim/i.test(t)) return 4;
  return fallback;
}
export function makeBlock(kind: Action, idx: number, quote = ""): Block {
  return { id: uid(), kind, idx, quote, q: [2, 1, 3, 0, 4, 7][idx] };
}
export function suggestions() {
  return [
    makeBlock("Structured notes", 0),
    makeBlock("Visualise", 5),
    makeBlock("Generate a diagram", 3),
    makeBlock("Generate example", 3),
    makeBlock("Create practice question", 0),
    makeBlock("Create flashcard", 1),
  ];
}
const labels: Record<Action, string> = {
  Explain: "Explanation",
  Simplify: "In simpler terms",
  Visualise: "Interactive graph",
  "Generate a diagram": "Concept diagram",
  "Create flashcard": "Flashcard",
  "Generate example": "Worked example",
  "Create practice question": "Try it yourself",
  "Structured notes": "Structured notes",
  "Source citation": "Lecture source",
};
export function InlineBlock({
  b,
  change,
}: {
  b: Block;
  change: (b?: Block) => void;
}) {
  const { s, patch } = useApp(),
    [flip, turn] = useState(false),
    [answer, keep] = useState<Attempt>(),
    [guess, type] = useState("");
  const i = b.idx,
    custom = i < 0,
    c = concepts[i],
    ci = [1, 0, 2, 3, 0, 5][i],
    card = cards[ci];
  const folded = b.closed;
  function remember(yes: boolean) {
    const rest = s.reviews.filter(
      (x) => x.kind !== "card" || x.index !== ci || x.done,
    );
    patch({
      statuses: { ...s.statuses, [ci]: yes ? "Remembered" : "For review" },
      reviews: yes
        ? rest
        : [review(card[0], "card", ci, s.intervals[0]), ...rest],
    });
  }
  return (
    <article className="box pad stack inlineBlock" id={"block-" + b.id}>
      <div className="between">
        <div>
          <small>
            {custom ? "From my text" : "AI enhancement · prepared"}
            {b.accepted ? " · Accepted" : ""}
          </small>
          <h3>{labels[b.kind]}</h3>
        </div>
        <div className="row">
          {!b.accepted && (
            <button
              className="link"
              onClick={() => change({ ...b, accepted: true })}
            >
              <Check />
              Accept
            </button>
          )}
          <button
            className="icon"
            aria-label={folded ? "Expand block" : "Collapse block"}
            onClick={() => change({ ...b, closed: !folded })}
          >
            {folded ? <ChevronDown /> : <ChevronUp />}
          </button>
          <button
            className="icon"
            aria-label="Remove block"
            onClick={() => change()}
          >
            <Trash2 />
          </button>
        </div>
      </div>
      {!folded && (
        <>
          {b.quote && !custom && <blockquote>{b.quote}</blockquote>}
          {custom ? (
            <>
              <p>Recall the missing part of your note.</p>
              <strong>
                {b.quote
                  .split(/\s+/)
                  .map((word, k, words) =>
                    k >= Math.floor(words.length * 0.6) ? "____" : word,
                  )
                  .join(" ")}
              </strong>
              {b.kind === "Create practice question" && (
                <input
                  aria-label="Your recall"
                  value={guess}
                  onChange={(e) => type(e.target.value)}
                />
              )}
              <button onClick={() => turn(!flip)}>
                {flip ? "Hide text" : "Check against my note"}
              </button>
              {flip && <blockquote>{b.quote}</blockquote>}
            </>
          ) : b.kind === "Structured notes" ? (
            <>
              <h2>Gradient Descent</h2>
              <p>
                Minimise a differentiable loss by iteratively moving opposite
                its gradient. For this single parameter, the objective is J(θ) =
                θ².
              </p>
              <h3>From loss to update</h3>
              <div
                className="math"
                dangerouslySetInnerHTML={{
                  __html: katex.renderToString(
                    String.raw`\theta_{t+1}=\theta_t-\alpha(2\theta_t)=(1-2\alpha)\theta_t`,
                  ),
                }}
              />
              <p>
                At iteration t, θ is the current parameter. The derivative 2θ
                determines the direction and α scales the step. A zero slope
                stops the update.
              </p>
              <p>
                Track the distance to zero. Crossing the minimum alone doesn’t
                tell you whether the steps settle.
              </p>
              <Citation page={3} />
            </>
          ) : b.kind === "Visualise" ? (
            <Lab />
          ) : b.kind === "Generate a diagram" ? (
            <ConceptMap />
          ) : b.kind === "Create practice question" ? (
            <Question
              previous={answer}
              id={b.q!}
              origin="Notebook practice"
              after={keep}
            />
          ) : b.kind === "Create flashcard" ? (
            <>
              <button className="card" onClick={() => turn(!flip)}>
                <small>{s.statuses[ci] || "Recall"}</small>
                {card[+flip]}
                <small>Tap to flip</small>
              </button>
              <div className="row">
                <button onClick={() => remember(true)}>Remembered</button>
                <button onClick={() => remember(false)}>For review</button>
                <Citation page={card[2]} />
              </div>
            </>
          ) : (
            <>
              <h3>{c[0]}</h3>
              <p>
                {b.kind === "Simplify"
                  ? simple[i]
                  : b.kind === "Generate example"
                    ? examples[i]
                    : c[1]}
              </p>
              <Citation page={c[2]} />
            </>
          )}
        </>
      )}
    </article>
  );
}
export function ToolsPanel({
  n,
  quote,
  selected,
  add,
  convert,
  close,
}: {
  n: Note;
  quote: string;
  selected: boolean;
  add: (b: Block) => void;
  convert: () => void;
  close: () => void;
}) {
  const { s, patch, open, toast } = useApp(),
    { bookOf } = useLibrary(),
    [popup, set] = useState(""),
    [value, type] = useState(""),
    [due, when] = useState(date(s.intervals[1]));
  const course = bookOf(n).course,
    p = n.pages[n.pos];
  const supports =
    !!n.demo ||
    (!course &&
      n.week === 5 &&
      n.lecture === 7 &&
      (!p.source || s.sources.some((x) => x.id === p.source?.id && x.path)));
  const idx = topic(
    quote,
    supports
      ? p.source?.id === "slides"
        ? ([0, 1, 3, 5, 4][p.source.num - 1] ?? 3)
        : ([3, 3, 5][n.pos] ?? 3)
      : -1,
  );
  const supported =
    supports ||
    (idx >= 0 && /gradient|θ|learning rate|derivative|α|J\(/i.test(quote));
  const refs = s.sources.filter(
    (x) =>
      x.selected &&
      (x.id === p.source?.id ||
        (x.course === course && x.week === n.week) ||
        (supports && x.id === "slides")),
  );
  const linked = refs.some((x) => x.id === "slides");
  const available = supported && linked && supports;
  const excerpt = (
    quote ||
    documentText(p.body).trim() ||
    p.marks
      .filter((x) => x.kind === "Text" || x.kind === "Sample")
      .map(plain)
      .join(" ")
  )
    .trim()
    .slice(0, 800);
  function run(a: Action) {
    if (!available) {
      if (
        (a === "Create flashcard" || a === "Create practice question") &&
        excerpt
      )
        add(makeBlock(a, -1, excerpt));
      else
        toast(
          "Select typed text for recall, or open the Lecture 7 demo for cited explanations.",
        );
      return;
    }
    if (a === "Structured notes") convert();
    else add(makeBlock(a, idx, quote));
  }
  function schedule() {
    const item = {
      ...review(
        popup === "Ask a doubt"
          ? value.trim()
          : n.title + " · Page " + (n.pos + 1),
        popup === "Ask a doubt" ? "doubt" : "note",
        0,
        0,
        "",
      ),
      noteId: n.id,
      pageId: p.id,
      quote: excerpt,
      due: popup === "Ask a doubt" ? date() : due,
    };
    patch({ reviews: [item, ...s.reviews] });
    toast(
      popup === "Ask a doubt"
        ? "Doubt saved in review queue"
        : "Revision scheduled",
    );
    set("");
  }
  const controls = [
    ["Explain", Lightbulb],
    ["Simplify", CaseSensitive],
    ["Generate example", NotebookPen],
    ["Generate a diagram", Workflow],
    ["Visualise", ChartSpline],
    ["Structured notes", ClipboardList],
    ["Create flashcard", Layers],
    ["Create practice question", ListChecks],
    ["Source citation", BookMarked],
  ] as const;
  return (
    <section className="studioRail">
      <div className="between">
        <h3>
          <BookOpen />
          Learning Studio
        </h3>
        <button
          className="icon"
          aria-label="Collapse Learning Studio"
          onClick={close}
        >
          <PanelRightClose />
        </button>
      </div>
      <div className="contextLabel">
        <small>
          {selected
            ? "Selected content"
            : "Page " + (n.pos + 1) + " · " + (n.demo ? "Lecture 7" : n.title)}
        </small>
        {quote && <blockquote>{quote}</blockquote>}
        <small>
          {available
            ? "Prepared Lecture 7 examples. No handwriting recognition."
            : "Local recall uses typed text. Cited suggestions require the active Lecture 7 demo."}
        </small>
      </div>
      <div className="toolGroup" onMouseDown={(e) => e.preventDefault()}>
        {controls.map(([a, I], i) => (
          <div key={a}>
            {i === 0 ? (
              <small>Understand</small>
            ) : i === 5 ? (
              <small>Create</small>
            ) : null}
            <button
              disabled={
                !available &&
                (!excerpt ||
                  !["Create flashcard", "Create practice question"].includes(a))
              }
              onClick={() => run(a)}
            >
              <I />
              {a === "Explain"
                ? selected
                  ? "Explain selection"
                  : "Explain page"
                : a === "Visualise"
                  ? "Visualise concept"
                  : a}
            </button>
          </div>
        ))}
        <button
          onClick={() => {
            set("Ask a doubt");
            type("");
          }}
        >
          <MessageCircleQuestion />
          Ask a doubt
        </button>
        <button onClick={() => set("Schedule revision")}>
          <CalendarPlus />
          Schedule revision
        </button>
      </div>
      <div className="linked">
        <div className="between">
          <small>Linked sources</small>
          <button
            aria-label="Manage sources"
            className="icon"
            onClick={() => open({ type: "sources" })}
          >
            <Plus />
          </button>
        </div>
        {refs.length ? (
          refs.map((x) => (
            <button
              key={x.id}
              onClick={() =>
                open({
                  type: "source",
                  src: x,
                  page: p.source?.id === x.id ? p.source.num : 1,
                })
              }
            >
              <FileText />
              {x.name}
            </button>
          ))
        ) : (
          <small>No selected sources for this lecture.</small>
        )}
      </div>
      {popup && (
        <Popup title={popup} close={() => set("")}>
          <div className="stack">
            <small>
              {n.title} · Page {n.pos + 1}
            </small>
            {popup === "Ask a doubt" ? (
              <>
                {excerpt && <blockquote>{excerpt}</blockquote>}
                <textarea
                  placeholder="What is still unclear?"
                  value={value}
                  onChange={(e) => type(e.target.value)}
                  maxLength={300}
                />
                <small>
                  Save this question with your selection for revision. No live
                  AI chat.
                </small>
                {available && value.trim() && (
                  <div className="hint">
                    Related lecture idea · {concepts[topic(value, idx)][1]}{" "}
                    <button
                      className="link"
                      onClick={() => {
                        const num = concepts[topic(value, idx)][2];
                        set("");
                        open({
                          type: "source",
                          src: s.sources.find((x) => x.id === "slides"),
                          page: num,
                        });
                      }}
                    >
                      Lecture 7 · p. {concepts[topic(value, idx)][2]}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <label>
                Revision date
                <input
                  type="date"
                  value={due}
                  min={date()}
                  onChange={(e) => when(e.target.value)}
                />
              </label>
            )}
            <button
              className="primary"
              disabled={popup === "Ask a doubt" ? !value.trim() : due < date()}
              onClick={schedule}
            >
              {popup === "Ask a doubt" ? "Save doubt" : "Add to queue"}
            </button>
          </div>
        </Popup>
      )}
    </section>
  );
}
