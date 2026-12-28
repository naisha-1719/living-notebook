import {
  Network,
  ChartNoAxesCombined,
  Database,
  Boxes,
  ChartSpline,
} from "lucide-react";
export const courses = [
  {
    name: "Machine Learning Foundations",
    code: "CS301",
    icon: Network,
    ink: "#126e60",
    paper: "#d8eee6",
    topic: "Gradient Descent",
    text: "Move against the gradient to reduce a differentiable loss.",
  },
  {
    name: "Probability and Statistics",
    code: "MA302",
    icon: ChartSpline,
    ink: "#7254a3",
    paper: "#ece6f9",
    topic: "Conditional probability",
    text: "For P(B) > 0, P(A | B) = P(A ∩ B) / P(B). Restrict the sample space to B before counting the outcomes in A.",
  },
  {
    name: "Database Management Systems",
    code: "CS303",
    icon: Database,
    ink: "#a65333",
    paper: "#fbe5d8",
    topic: "Relational joins",
    text: "An inner join returns matching pairs. A left join also retains unmatched left rows, with NULL values for the right columns.",
  },
  {
    name: "Linear Algebra",
    code: "MA304",
    icon: Boxes,
    ink: "#3f6799",
    paper: "#e0ecfc",
    topic: "Change of basis",
    text: "The columns of a basis matrix B are basis vectors in standard coordinates. A coordinate vector c represents x = Bc.",
  },
  {
    name: "Microeconomics",
    code: "EC305",
    icon: ChartNoAxesCombined,
    ink: "#746825",
    paper: "#f6edcd",
    topic: "Elasticity of demand",
    text: "Price elasticity measures the percentage change in quantity demanded per percentage change in price, other factors held constant.",
  },
];
export const lectures = [
  [
    "Introduction to Machine Learning",
    "A model learns a rule from examples. Keep a test set separate to estimate how the rule performs on unseen data.",
  ],
  [
    "Linear Regression",
    "Predict a response with a weighted sum of features and an intercept. A residual is the observed response minus the prediction.",
  ],
  [
    "Loss Functions",
    "A loss assigns a numerical cost to prediction errors. Squaring a residual makes errors of either sign contribute positively when nonzero.",
  ],
  [
    "Optimisation fundamentals",
    "The gradient points in the direction of steepest local increase in Euclidean space. A sufficiently small step in the opposite direction decreases a smooth loss at a nonstationary point.",
  ],
  [
    "Gradient Descent",
    "Use a derivative to choose a direction and a learning rate to set the step size. Explore the quadratic loss in Lecture 7.",
  ],
  [
    "Regularisation",
    "A penalty on parameter size can discourage overfitting. Ridge regression adds a multiple of the sum of squared coefficients to the training loss.",
  ],
];
export const lecture = (course: number, week: number) =>
  course ? 5 : [1, 2, 4, 6, 7, 9][week - 1];
export type Source = {
  id: string;
  name: string;
  course: number;
  week: number;
  selected: boolean;
  note: boolean;
  path?: string;
};
export const samples: Source[] = [
  "ML Foundations — Lecture 7.pdf",
  "Govind’s handwritten Gradient Descent notes.pdf",
  "Week 5 Practice Worksheet.pdf",
].map((name, i) => ({
  id: ["slides", "notes", "sheet"][i],
  name,
  course: 0,
  week: 5,
  selected: true,
  note: i === 1,
  path: ["lecture-7", "govind", "worksheet"][i] + ".pdf",
}));
export const concepts = [
  [
    "Loss function",
    "A scalar cost measures how far a model is from its goal. Here J(θ) = θ² has its minimum at zero.",
    1,
  ],
  [
    "Gradient",
    "The derivative 2θ gives the local slope. Its sign tells you which way the loss increases.",
    2,
  ],
  [
    "Learning rate",
    "The positive multiplier α scales the gradient. A step has length α |2θ| for this loss.",
    2,
  ],
  [
    "Parameter update",
    "Subtract the scaled gradient from the current parameter to get the next value.",
    3,
  ],
  [
    "Optimisation",
    "The goal is to find parameters with low loss. Gradient descent is one iterative method.",
    1,
  ],
  [
    "Convergence",
    "A sequence converges if it approaches a fixed limit. Check the distance to the minimum after each step.",
    4,
  ],
] as const;
export const cards = [
  [
    "Which direction reduces a smooth loss locally when the gradient is nonzero?",
    "Take a sufficiently small step in the negative gradient direction.",
    2,
  ],
  ["What is the derivative of J(θ) = θ²?", "2θ, by the power rule.", 2],
  [
    "How does α affect a single update?",
    "It scales the gradient. With a fixed gradient, doubling α doubles the step length.",
    2,
  ],
  [
    "What does a zero gradient do to the update?",
    "The parameter stays fixed. In general this need not be a minimum.",
    3,
  ],
  [
    "What makes an update cross zero for J(θ) = θ² and θ ≠ 0?",
    "A negative factor 1 − 2α, which occurs when α > 0.5.",
    4,
  ],
  [
    "When does this quadratic converge to zero for any starting value?",
    "Exactly when |1 − 2α| < 1, or 0 < α < 1.",
    4,
  ],
] as const;
export const questions = [
  {
    title: "Parameter update",
    prompt:
      "Given J(θ) = θ², θ = 2 and α = 0.1, what is the next parameter value?",
    choices: ["1.8", "1.6", "2.4", "0.4"],
    correct: 1,
    hint: "Differentiate first. Then subtract the step from the starting value.",
    why: "The gradient is 2θ = 4. The step is 0.1 × 4 = 0.4, so θ₁ = 2 − 0.4 = 1.6.",
    page: 3,
  },
  {
    title: "Gradient direction",
    prompt:
      "At θ = −3, the gradient of J(θ) = θ² is −6. With a small positive learning rate, which way does θ move?",
    choices: [
      "Towards more negative values",
      "It stays fixed",
      "Towards zero",
      "It always jumps to zero",
    ],
    correct: 2,
    hint: "What happens when you subtract a negative number?",
    why: "Subtracting α × (−6) adds 6α to θ. A small positive step moves the parameter right, towards the minimum.",
    page: 2,
  },
  {
    title: "Shifting the minimum",
    prompt:
      "A new model has loss J(w) = (w − 4)². Starting at w = 1 with α = 0.5, where does one update land?",
    choices: ["w = 0", "w = 1", "w = −2", "w = 4"],
    correct: 3,
    hint: "Use the displacement from 4 in the derivative.",
    why: "The gradient is 2(w − 4) = −6. Subtracting half of −6 takes w from 1 to 4. The minimum has moved.",
    page: 5,
  },
  {
    title: "Step size",
    prompt:
      "The gradient doubles while α is halved. What happens to the step length?",
    choices: [
      "It doubles",
      "It halves",
      "It stays the same",
      "It becomes zero",
    ],
    correct: 2,
    hint: "Compare the product before and after the change.",
    why: "The length is α times the magnitude of the gradient. The factors 2 and ½ cancel.",
    page: 2,
  },
  {
    title: "Stationary points",
    prompt:
      "A differentiable loss has zero slope at the current parameter. What does standard gradient descent do next?",
    choices: [
      "Leaves the parameter unchanged",
      "Finds a global minimum",
      "Changes the learning rate",
      "Moves left",
    ],
    correct: 0,
    hint: "Substitute zero into the update rule.",
    why: "The step vanishes. Zero slope alone does not prove a minimum for a general loss.",
    page: 3,
  },
  {
    title: "Curvature",
    prompt:
      "Moving from J(θ) = θ² to J(θ) = 2θ², how should α change to keep identical updates?",
    choices: ["Double it", "Halve it", "Leave it fixed", "Subtract 2"],
    correct: 1,
    hint: "How does multiplying a function by two affect its derivative?",
    why: "The gradient changes from 2θ to 4θ. Halving the learning rate preserves the product.",
    page: 5,
  },
  {
    title: "Learning rate",
    prompt:
      "What do you think happens when the learning rate increases to 1.1?",
    choices: [
      "Converges faster",
      "Oscillates with shrinking updates",
      "Oscillates with growing updates",
    ],
    correct: 2,
    hint: "Look at the sign and magnitude of 1 − 2α separately.",
    why: "At α = 1.1 the factor is −1.2. Each step flips the sign and increases the distance from zero by 20%.",
    page: 4,
  },
  {
    title: "Alternating updates",
    prompt:
      "For J(θ) = θ² and α = 1, start at θ = 2. What happens to the loss?",
    choices: [
      "It falls to zero",
      "It stays at 4",
      "It grows forever",
      "It becomes negative",
    ],
    correct: 1,
    hint: "What is the square of the next parameter?",
    why: "The factor is −1, so θ switches between 2 and −2. The squared loss stays at 4.",
    page: 4,
  },
  {
    title: "New coordinates",
    prompt:
      "A model uses J(x) = (x + 3)². At x = −1, which direction reduces loss for a tiny step?",
    choices: ["Right", "Neither", "Left"],
    correct: 2,
    hint: "Find the centre of this shifted square.",
    why: "The derivative is 2(x + 3) = 4 at −1. Move left towards −3.",
    page: 5,
  },

  ...[0.1, 0.5, 0.75].map((a, i) => ({
    title: "Learning rate " + a,
    prompt: "Starting at θ = 2, what happens at α = " + a + "?",
    choices: [
      "Gradual decrease without crossing zero",
      "Reaches zero in one step",
      "Alternates with shrinking magnitude",
      "Alternates with growing magnitude",
    ],
    correct: i,
    hint: "Compare 1 − 2α to zero. Is its absolute value below one?",
    why: [
      "Each update multiplies θ by 0.8. It stays positive and tends to zero.",
      "The factor is zero, so even the first update lands at the minimum.",
      "The factor is −0.5, which reverses the sign and halves the distance.",
    ][i],
    page: 4,
  })),
];
export const sets = [
  [0, 1, 2],
  [3, 4, 5],
  [7, 8, 3],
];
export type Attempt = {
  q: number;
  answer: number;
  mode: "Independent" | "Hint-assisted" | "Viewed directly";
  hint: boolean;
  time: number;
  origin: string;
};
export type Review = {
  id: string;
  title: string;
  due: string;
  kind: "doubt" | "question" | "card" | "concept" | "note";
  noteId?: string;
  pageId?: string;
  quote?: string;
  index: number;
  done?: boolean;
  source: string;
};
export function date(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export const format = (day: string) =>
  new Date(day + "T12:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
export const review = (
  title: string,
  kind: Review["kind"],
  index: number,
  days = 0,
  source = "slides",
): Review => ({
  title,
  kind,
  index,
  due: date(days),
  id: crypto.randomUUID(),
  source,
});
export type Session = {
  ids: number[];
  pos: number;
  attempts: Attempt[];
  complete: boolean;
  origin: string;
};
export const initial = () => ({
  sources: samples,
  imported: false,
  created: false,
  enhancement: "pending",
  saved: false,
  suggestion:
    "Think of walking downhill in fog. The slope under your feet tells you which way is up. Step the other way, then measure the slope again.",
  language: "English",
  light: false,
  low: false,
  intervals: [1, 7, 30],
  flags: [] as number[],
  annotations: {} as Record<string, string>,
  statuses: {} as Record<number, string>,
  history: [] as Attempt[],
  sessions: [] as Session[],
  session: null as Session | null,
  reviews: [
    review("Why does divergence happen?", "doubt", 6, 0, "notes"),
    review("Revisit loss functions", "concept", 0),
    review("Gradient direction", "question", 1, 1),
    review("Step size", "question", 3, 7),
  ],
});
export type State = ReturnType<typeof initial>;
export const key = "finbulls.living.v1";
export function read(): State {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") || initial();
  } catch {
    return initial();
  }
}
