import type { JSONContent } from "@tiptap/core";
import { createStore } from "idb-keyval";
import { courses } from "./data";
export const notebookStore = createStore("living-notebook-pages", "library");
export const uid = () => crypto.randomUUID() as string;
export type Tool =
  | "Pen"
  | "Pencil"
  | "Highlighter"
  | "Eraser"
  | "Select"
  | "Text"
  | "Rectangle"
  | "Ellipse"
  | "Triangle"
  | "Line"
  | "Arrow"
  | "Pan";
export type Mark = {
  id: string;
  kind: Tool | "Sample" | "Image";
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  size: number;
  ink?: string;
  text?: string;
  rich?: JSONContent;
  src?: string;
  turn?: number;
};
export type Action =
  | "Explain"
  | "Simplify"
  | "Generate example"
  | "Generate a diagram"
  | "Visualise"
  | "Create flashcard"
  | "Create practice question"
  | "Structured notes"
  | "Source citation";
export type Block = {
  id: string;
  kind: Action;
  idx: number;
  quote: string;
  accepted?: boolean;
  closed?: boolean;
  q?: number;
};
export type Sheet = {
  id: string;
  paper: "Ruled" | "Grid" | "Dot grid" | "Blank";
  light: boolean;
  marks: Mark[];
  // Page text is independent of movable text boxes and original source files.
  body?: JSONContent;
  bodyTop?: number;
  example?: boolean;
  blocks: Block[];
  source?: { id: string; num: number };
};
export type Book = { id: string; name: string; course: number };
export const inputModes = ["Handwriting", "Typing", "Hybrid"] as const;
export type InputMode = (typeof inputModes)[number];
export type Note = {
  id: string;
  title: string;
  book: string;
  week: number;
  lecture: number;
  pages: Sheet[];
  pos: number;
  inputMode?: InputMode;
  demo?: boolean;
  updated: number;
};
export type Library = {
  notes: Note[];
  books: Book[];
  custom: string[];
  active: string;
};
export const blank = (base?: Sheet): Sheet => ({
  id: uid(),
  paper: base?.paper || "Dot grid",
  light: base?.light || false,
  marks: [],
  blocks: [],
});
export const newNote = (
  book: string,
  title: string,
  week: number,
  lecture: number,
): Note => ({
  id: uid(),
  book,
  title,
  week,
  lecture,
  pages: [blank()],
  pos: 0,
  updated: Date.now(),
});
export const W = 920,
  H = 1160;
export function documentText(node?: JSONContent): string {
  if (!node) return "";
  if (node.type === "text") return node.text || "";
  if (node.type === "equation" || node.type === "blockEquation")
    return node.attrs?.latex || "";
  if (node.type === "hardBreak") return "\n";
  const inline =
    node.type === "paragraph" ||
    node.type === "heading" ||
    node.type === "codeBlock";
  return node.content?.map(documentText).join(inline ? "" : "\n") || "";
}
export function inkBottom(page: Sheet) {
  return page.marks.reduce(
    (y, m) => Math.max(y, m.y + Math.max(0, m.h)),
    page.source ? H : 0,
  );
}
// Once typing begins, keep this origin stable when strokes are added or moved.
export function bodyOrigin(page: Sheet) {
  const bottom = inkBottom(page);
  return page.bodyTop ?? (bottom ? bottom + 24 : 0);
}
export const violet = "#c6b3ff",
  mint = "#85ddca",
  white = "#f3f3f7",
  gold = "#f3cf85",
  pink = "#f6a1ac",
  blue = "#98c8ff";
export const inks = [white, violet, mint, gold, pink, blue];
export const darkInks = [
  "#1e2335",
  "#64409d",
  "#116854",
  "#885313",
  "#a53152",
  "#2b5399",
];
export function ink(c: string, light: boolean) {
  const i = inks.indexOf(c);
  return light && i !== -1 ? darkInks[i] : c;
}
function line(
  x: number,
  y: number,
  text: string,
  size = 36,
  color = white,
  turn = -1,
): Mark {
  return {
    id: uid(),
    kind: "Sample",
    x,
    y,
    text,
    w: Math.min(W - x, size * text.length * 0.47),
    h: size * 1.35,
    size,
    color,
    turn,
  };
}
function path(ink: string, color = violet, size = 3): Mark {
  return { id: uid(), kind: "Pen", x: 0, y: 0, w: W, h: H, ink, color, size };
}
const sheet = (...marks: Mark[]): Sheet => ({ ...blank(), marks });
export function seed(): Library {
  const book = uid();
  const gd = newNote(book, "Gradient Descent", 5, 7);
  gd.demo = true;
  gd.pages = [
    sheet(
      line(66, 44, "Gradient Descent", 63, white, -1.5),
      line(607, 67, "Week 5   /   Lec 07", 31, violet, 1),
      path("M68 123 Q214 110 445 116 M85 130 Q213 116 401 122", violet, 3.5),
      line(73, 163, "Goal :  minimise the loss", 41, mint),
      line(100, 229, "J(θ) = θ²", 47),
      line(93, 310, "slope  =  2θ", 39),
      line(80, 392, "move against the gradient !", 36, gold, -2),
      path(
        "M645 166 Q641 270 646 392 M481 357 Q650 354 834 356 M636 181 L645 165 653 182 M818 348 L834 356 818 364",
        white,
        2.5,
      ),
      path("M508 194 Q645 519 784 194", mint, 4),
      path(
        "M766 231 L736 281 737 266 M736 281 L751 276 M724 299 L691 334 696 318 M691 334 L708 330",
        gold,
        3.5,
      ),
      line(589, 140, "J(θ)", 29, white),
      line(829, 361, "θ", 30),
      line(694, 145, "start here", 26, gold, -5),
      path("M750 179 Q769 195 770 223", gold, 2),
      line(81, 495, "Update rule", 43, violet),
      path("M76 547 Q178 540 248 545", violet),
      line(113, 578, "θ(next) = θ − α × gradient", 48),
      path("M379 652 Q389 681 437 688 M424 677 L438 688 422 694", mint),
      line(448, 663, "learning rate  (step size)", 32, mint, 1),
      line(89, 745, "small α   →   slow ...", 38),
      line(100, 808, "bigger step   →   faster ?", 37),
      path("M78 907 Q72 954 81 1005 L764 999 Q773 963 764 903 Z", pink, 2.4),
      line(104, 925, "Why does it diverge if α is too large ?", 39, pink, 0.15),
    ),
    sheet(
      line(64, 48, "Working it out", 59),
      line(83, 167, "start at  θ = 2,   α = 0.1", 43, mint),
      line(104, 255, "gradient  = 2 × 2 = 4", 39),
      line(95, 348, "θ₁ = 2 − 0.1 × 4", 49),
      line(143, 433, "= 1.6", 48, gold),
      line(85, 561, "new loss = (1.6)²", 41),
      line(130, 627, "less than 4  ✓", 42, mint),
      line(88, 761, "try α = 0.5 next ...", 38, violet),
    ),
    sheet(
      line(74, 53, "Convergence ?", 60),
      line(86, 183, "substitute the gradient", 39, violet),
      line(93, 273, "θ(next) = θ − 2αθ", 44),
      line(184, 348, "= (1 − 2α) θ", 45, gold),
      line(83, 478, "crossing zero is possible", 41),
      line(92, 585, "α = .75   vs   1.10", 44, mint),
      line(98, 699, "both flip sign ...", 39),
      line(85, 797, "how do I tell if it settles ?", 42, pink),
    ),
  ];
  const loss = newNote(book, "Loss functions", 3, 4);
  loss.pages = [
    sheet(
      line(64, 48, "Loss functions", 61),
      line(80, 186, "residual = observed − predicted", 39, mint),
      line(95, 285, "why square the errors ?", 40, gold),
      line(87, 386, "+2 and −2  →  both cost 4", 40),
    ),
  ];
  const regression = newNote(book, "Linear regression", 2, 2);
  regression.pages = [
    sheet(
      line(64, 48, "Linear regression", 58),
      line(95, 166, "ŷ = wx + b", 50, mint),
      line(94, 259, "w = slope,    b = intercept", 38),
    ),
  ];
  return {
    notes: [gd, loss, regression],
    books: [{ id: book, name: "ML Foundations", course: 0 }],
    custom: [],
    active: gd.id,
  };
}
export function syncCourses(list: string[]) {
  courses.splice(
    5,
    courses.length,
    ...list.map((name, i) => ({
      ...courses[i % 5],
      name,
      code: "S3-" + (i + 6),
      topic: "Class notes",
      text: "Add course material or create your first lecture note.",
    })),
  );
}
export function matches(note: Note, value: string) {
  const q = value.toLowerCase();
  return (
    note.title.toLowerCase().includes(q) ||
    note.pages.some(
      (p) =>
        documentText(p.body).toLowerCase().includes(q) ||
        p.marks.some((m) =>
          [m.text, JSON.stringify(m.rich)].join(" ").toLowerCase().includes(q),
        ),
    )
  );
}
