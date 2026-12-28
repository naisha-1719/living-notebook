import { useState, useEffect } from "react";
import {
  Lightbulb,
  Play,
  Pause,
  RotateCcw,
  StepForward,
  Flag,
} from "lucide-react";
import { questions, type Attempt } from "./data";
import { Citation, useApp } from "./context";
export function Question({
  id,
  origin,
  previous,
  session = false,
  after,
}: {
  id: number;
  origin: string;
  previous?: Attempt;
  session?: boolean;
  after?: (a: Attempt) => void;
}) {
  const { record, s, patch } = useApp(),
    q = questions[id];
  const [choice, select] = useState(-1),
    [hint, help] = useState(false),
    [answer, set] = useState(previous);
  function submit(direct = false) {
    const a: Attempt = {
      q: id,
      origin,
      hint,
      time: Date.now(),
      answer: direct ? -1 : choice,
      mode: direct ? "Viewed directly" : hint ? "Hint-assisted" : "Independent",
    };
    set(a);
    record(a, session);
    after?.(a);
  }
  const flagged = s.flags.includes(id);
  return (
    <div className="stack question">
      <h3>{q.prompt}</h3>
      {id === 0 && s.language === "Tamil" && (
        <div lang="ta">
          J(θ) = θ², θ = 2 மற்றும் learning rate α = 0.1 எனில், அடுத்த θ மதிப்பு என்ன?
        </div>
      )}
      {!answer ? (
        <>
          <div className="answers">
            {q.choices.map((c, i) => (
              <button
                key={i}
                aria-pressed={choice === i}
                onClick={() => select(i)}
              >
                <span>{"ABCD"[i]}</span>
                {c}
              </button>
            ))}
          </div>
          {hint && <div className="hint">{q.hint}</div>}
          <div className="row">
            <button
              className="primary"
              disabled={choice < 0}
              onClick={() => submit()}
            >
              {origin === "Learning rate lab" || id === 6
                ? "Submit prediction"
                : "Submit answer"}
            </button>
            <button disabled={hint} onClick={() => help(true)}>
              <Lightbulb />
              Hint
            </button>
            <button className="link" onClick={() => submit(true)}>
              Show explanation
            </button>
          </div>
          <small>
            Revealing an explanation skips this attempt and records a direct
            view.
          </small>
        </>
      ) : (
        <div
          className={
            "feedback " +
            (answer.answer === q.correct
              ? "correct"
              : answer.answer === -1
                ? "hint"
                : "missed")
          }
          role="status"
        >
          <strong>
            {answer.answer === -1
              ? "Viewed directly"
              : (answer.answer === q.correct ? "Correct" : "Try this again") +
                " · " +
                answer.mode}
          </strong>
          {answer.answer !== -1 && answer.answer !== q.correct && (
            <p>Your answer · {q.choices[answer.answer]}</p>
          )}
          <p>
            <b>{q.choices[q.correct]}</b> — {q.why}
          </p>
          {answer.answer !== q.correct && (
            <p>Try asking yourself this next time. {q.hint}</p>
          )}
          {id === 0 && s.language === "Tamil" && (
            <p lang="ta">
              Gradient 2θ = 4. எனவே அடுத்த மதிப்பு 2 − 0.1 × 4 = 1.6.
            </p>
          )}
          <div className="between">
            <Citation page={q.page} />
            <button
              className="link"
              onClick={() =>
                patch({
                  flags: flagged
                    ? s.flags.filter((x) => x !== id)
                    : [...s.flags, id],
                })
              }
            >
              <Flag />
              {flagged ? "Flagged locally" : "Flag for review"}
            </button>
          </div>
          {answer.mode !== "Independent" || answer.answer !== q.correct ? (
            <small>Revisit in your review queue.</small>
          ) : null}
        </div>
      )}
    </div>
  );
}
export function sequence(alpha: number, n: number) {
  return Array.from({ length: n + 1 }, (_, i) => 2 * (1 - 2 * alpha) ** i);
}
function Plot({ values, loss }: { values: number[]; loss?: boolean }) {
  const limit = Math.max(
    3,
    Math.ceil(Math.max(...values.map(Math.abs)) * 1.12),
  );
  const max = loss ? limit ** 2 : limit,
    min = loss ? 0 : -limit;
  const x = (v: number) =>
      loss ? 177 + (v * 130) / limit : 47 + (260 * v) / 10,
    y = (v: number) => 180 - (144 * (v - min)) / (max - min);
  const points = values.map((v, i) => [x(loss ? v : i), y(loss ? v * v : v)]);
  const curve = Array.from({ length: 101 }, (_, i) => {
    const v = limit * (i / 50 - 1);
    return x(v) + "," + y(v * v);
  }).join(" ");
  const ticks = loss ? [-limit, 0, limit] : [0, 2, 4, 6, 8, 10];
  return (
    <div className="plot">
      <strong>{loss ? "Loss function" : "Parameter by iteration"}</strong>
      <svg
        viewBox="0 0 330 222"
        role="img"
        aria-label={
          loss
            ? "Squared loss with parameter updates"
            : "Parameter over iterations"
        }
      >
        {[min, (max + min) / 2, max].map((t) => (
          <g key={t}>
            <path d={"M47 " + y(t) + "H307"} stroke="#d9dfe1" />
            <text x="40" y={y(t) + 4} textAnchor="end">
              {t}
            </text>
          </g>
        ))}
        <path d={"M47 " + y(0) + "H307M" + x(0) + " 36V180"} stroke="#748483" />
        {ticks.map((t) => (
          <text key={t} x={x(t)} y="198" textAnchor="middle">
            {t}
          </text>
        ))}
        <text x="47" y="20">
          {loss ? "J(θ)" : "θ"}
        </text>
        <text x="177" y="217" textAnchor="middle">
          {loss ? "θ" : "Iteration t"}
        </text>
        {loss && (
          <polyline
            points={curve}
            fill="none"
            stroke="#8973ba"
            strokeWidth="2.5"
          />
        )}
        <polyline
          points={points.map((p) => p.join(",")).join(" ")}
          fill="none"
          stroke="#0a7062"
          strokeWidth="2"
          strokeDasharray={loss ? "5 3" : undefined}
        />
        {points.map(([cx, cy], i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={i === points.length - 1 ? 5 : 3.5}
            fill={i === points.length - 1 ? "#ce4a37" : "#08665c"}
            stroke="white"
          >
            <title>{"t = " + i + ", θ = " + values[i].toFixed(4)}</title>
          </circle>
        ))}
      </svg>
    </div>
  );
}
export function Lab() {
  const { s } = useApp(),
    [show, reveal] = useState(false),
    [prediction, predict] = useState(6),
    [alpha, rate] = useState(1.1),
    [n, step] = useState(6),
    [play, toggle] = useState(false);
  useEffect(() => {
    if (!play) return;
    if (n >= 10) {
      toggle(false);
      return;
    }
    const t = setTimeout(() => step(n + 1), 600);
    return () => clearTimeout(t);
  }, [n, play]);
  const values = sequence(alpha, n),
    factor = 1 - 2 * alpha;
  function change(a: number) {
    rate(a);
    step(6);
    toggle(false);
  }
  return (
    <section className="box pad stack" id="lab">
      <div className="between">
        <h2>Learning rate lab</h2>
        <small>J(θ) = θ² · θ₀ = 2</small>
      </div>
      {!show && (
        <>
          <div className="row">
            <small>Predict at α</small>
            {[0.1, 0.5, 0.75, 1.1].map((v, i) => (
              <button
                key={v}
                aria-pressed={alpha === v}
                onClick={() => {
                  rate(v);
                  predict([9, 10, 11, 6][i]);
                }}
              >
                {v}
              </button>
            ))}
          </div>
          <Question
            key={prediction}
            id={prediction}
            origin="Learning rate lab"
            after={() => reveal(true)}
          />
        </>
      )}
      {show && (
        <>
          <div className="between">
            <strong>Learning rate α = {alpha.toFixed(2)}</strong>
            <div className="row">
              {[0.1, 0.5, 0.75, 1.1].map((a) => (
                <button
                  key={a}
                  aria-pressed={a === alpha}
                  onClick={() => change(a)}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
          <input
            type="range"
            aria-label="Learning rate"
            min=".05"
            max="1.2"
            step=".01"
            value={alpha}
            onChange={(e) => change(+e.target.value)}
          />
          <div className="plots">
            <Plot loss values={values} />
            <Plot values={values} />
          </div>
          <div className="row legend">
            <span>● Updates</span>
            <span>● Current</span>
            <span>━ J(θ)</span>
          </div>
          <div className="between">
            <div className="row">
              <button
                className="primary"
                onClick={() => {
                  if (n === 10) step(0);
                  toggle(!play);
                }}
              >
                {play ? <Pause /> : <Play />}
                {play ? "Pause" : "Play"}
              </button>
              <button disabled={n === 10 || play} onClick={() => step(n + 1)}>
                <StepForward />
                Next iteration
              </button>
              <button
                onClick={() => {
                  step(0);
                  toggle(false);
                }}
              >
                <RotateCcw />
                Reset
              </button>
            </div>
            <strong data-testid="value">
              t = {n} · θ = {values[n].toFixed(4)}
            </strong>
          </div>
          <div className="hint">
            θ(t+1) = (1 − 2α)θ(t). The factor is <b>{factor.toFixed(2)}</b>.{" "}
            {alpha === 0.5
              ? "One update reaches zero."
              : alpha === 1
                ? "The sign flips at constant magnitude."
                : alpha > 1
                  ? "The sign alternates and the distance grows. The sequence diverges."
                  : alpha > 0.5
                    ? "The sign alternates while the magnitude shrinks towards zero."
                    : "Each update shrinks the parameter towards zero."}{" "}
            <Citation page={4} />
          </div>
          <small>
            For this quadratic only. Other losses may require different rates.
          </small>
          <Question
            id={prediction}
            previous={s.history.find(
              (a) => a.origin === "Learning rate lab" && a.q === prediction,
            )}
            origin="Learning rate lab"
          />
          <button
            onClick={() => {
              reveal(false);
              predict(6);
              change(1.1);
            }}
          >
            Predict again
          </button>
        </>
      )}
    </section>
  );
}
