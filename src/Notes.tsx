import { useState } from "react";
import { Check, NotebookPen, PanelRight, Save } from "lucide-react";
import katex from "katex";
import { Citation, useApp } from "./context";
import { Viewer } from "./Sources";
import { Lab } from "./Activity";
function MathLine({ text }: { text: string }) {
  return (
    <div
      className="math"
      dangerouslySetInnerHTML={{
        __html: katex.renderToString(text, { throwOnError: false }),
      }}
    />
  );
}
function Enhanced() {
  const { s, patch, toast } = useApp(),
    [edit, toggle] = useState(false),
    [draft, type] = useState(s.suggestion);
  function change(enhancement: string) {
    patch({ enhancement, saved: false });
    toggle(false);
  }
  return (
    <section className="box pad stack">
      <div className="between">
        <span className="tag">AI enhancement · prepared</span>
        <Citation page={1} />
      </div>
      <h2>Gradient Descent</h2>
      <div>
        Gradient descent is an iterative method for minimising a loss. At each
        step, move against the current gradient.
      </div>
      <div className="hint stack">
        <strong>Intuition · {s.enhancement}</strong>
        {s.enhancement === "dismissed" ? (
          <button onClick={() => change("pending")}>Restore suggestion</button>
        ) : edit ? (
          <>
            <textarea
              aria-label="Edit suggestion"
              value={draft}
              onChange={(e) => type(e.target.value)}
            />
            <div className="row">
              <button
                disabled={!draft.trim()}
                onClick={() => {
                  patch({
                    suggestion: draft,
                    enhancement: "edited by me",
                    saved: false,
                  });
                  toggle(false);
                }}
              >
                Save edit
              </button>
              <button onClick={() => toggle(false)}>Cancel</button>
            </div>
          </>
        ) : (
          <>
            <span>{s.suggestion}</span>
            <div className="row">
              {s.enhancement === "pending" && (
                <button onClick={() => change("accepted")}>
                  <Check />
                  Accept
                </button>
              )}
              <button
                onClick={() => {
                  type(s.suggestion);
                  toggle(true);
                }}
              >
                Edit
              </button>
              <button onClick={() => change("dismissed")}>Dismiss</button>
            </div>
          </>
        )}
      </div>
      <div className="between">
        <h3>My formula</h3>
        <Citation id="notes" page={1} />
      </div>
      <MathLine
        text={String.raw`J(\theta) = \theta^2 \quad J'(\theta) = 2\theta`}
      />
      <MathLine
        text={String.raw`\theta_{t+1} = \theta_t - \alpha J'(\theta_t)`}
      />
      <MathLine text={String.raw`= (1 - 2\alpha) \theta_t`} />
      <div>
        θ is the parameter, t counts updates, J is the loss, J′ is its gradient
        and α is the learning rate. <Citation page={2} />
      </div>
      <small>
        Check the transcription against your page. The explanation may miss
        lecture context.
      </small>
      <button
        className="primary"
        disabled={s.saved || edit}
        onClick={() => {
          patch({ saved: true });
          toast("Enhanced view saved");
        }}
      >
        <Save />
        {s.saved ? "Saved" : "Save enhanced view"}
      </button>
    </section>
  );
}
export function Notes() {
  const { s, patch, open, go } = useApp(),
    original = s.sources.find((x) => x.id === "notes");
  const [view, choose] = useState(s.created ? (s.saved ? 1 : 2) : 0),
    [busy, wait] = useState(false);
  function create() {
    wait(true);
    setTimeout(() => {
      patch({ created: true, imported: true });
      choose(2);
      wait(false);
    }, 550);
  }
  const canCreate =
    original?.selected &&
    s.sources.some((x) => x.id === "slides" && x.selected);
  return (
    <>
      <div className="title">
        <div>
          <small>Machine Learning Foundations · Week 5 · Lecture 7</small>
          <h1>Living Notes</h1>
        </div>
        <div className="row">
          <button onClick={() => open({ type: "sources" })}>
            <PanelRight />
            Sources
          </button>
          {s.created && (
            <button
              className="primary"
              onClick={() => document.getElementById("lab")?.scrollIntoView()}
            >
              Try the graph
            </button>
          )}
        </div>
      </div>
      {s.created && (
        <div className="tabs">
          {["Original", "Enhanced", "Compare"].map((v, i) => (
            <button key={v} aria-pressed={view === i} onClick={() => choose(i)}>
              {v}
            </button>
          ))}
        </div>
      )}
      <div
        className={
          view === 1
            ? "narrow stack"
            : "comparison " + (s.created && view === 0 ? "single" : "")
        }
      >
        {view !== 1 && (
          <section className="box pad">
            <div className="between">
              <h3>Original notes</h3>
              <small>Govind · Student writing</small>
            </div>
            {original ? (
              <>
                <Viewer src={original} />
                <details>
                  <summary>Text transcript</summary>Gradient Descent. Move
                  against the gradient. J(θ) = θ². Slope = 2θ. θ(next) = θ − α ×
                  gradient. α = learning rate, controls step size. Large α may
                  overshoot. Why does divergence happen?
                </details>
              </>
            ) : (
              <button onClick={() => open({ type: "import", note: true })}>
                Import prepared notes
              </button>
            )}
          </section>
        )}
        {!s.created ? (
          <section className="box pad stack">
            <NotebookPen />
            <h2>Gradient Descent</h2>
            <small>
              {s.imported ? "Imported sample" : "Prepared sample"} · 1
              handwritten page
            </small>
            <p>
              Pair the original page with Lecture 7 to check the formula,
              explore a graph and test your prediction.
            </p>
            <Citation page={2} />
            {!s.imported ? (
              <button
                className="primary"
                onClick={() => open({ type: "import", note: true })}
              >
                Import my notes
              </button>
            ) : (
              <button
                className="primary"
                disabled={busy || !canCreate}
                onClick={create}
              >
                {busy ? "Preparing comparison…" : "Create Living Notes"}
              </button>
            )}
            {!canCreate && (
              <p>
                Select both the original notes and lecture slides in Sources.
                Reimport any missing sample.
              </p>
            )}
            <small>Pre-generated demo. Your original stays unchanged.</small>
          </section>
        ) : (
          view !== 0 && <Enhanced />
        )}
      </div>
      {s.created && (
        <div className="stack below">
          <Lab />
          <div className="row">
            <button onClick={() => open({ type: "doubt" })}>
              Save a doubt
            </button>
            <button onClick={() => go("Learning Studio")}>
              Explore concept map in Studio
            </button>
            <button onClick={() => go("Weekly Practice")}>
              Weekly Practice
            </button>
          </div>
        </div>
      )}
    </>
  );
}
