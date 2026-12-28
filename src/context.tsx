import { createContext, useContext } from "react";
import type { State, Review, Source, Attempt } from "./data";
export const pages = [
  "Semester dashboard",
  "My courses",
  "Living Notes",
  "Weekly Practice",
  "Learning Studio",
  "Review queue",
  "Settings",
  "Course notebook",
  "Practice session",
  "Review activity",
  "My notebooks",
  "Note editor",
] as const;
export type Page = (typeof pages)[number];
export type Modal = {
  type:
    | "search"
    | "reset"
    | "import"
    | "source"
    | "remove"
    | "schedule"
    | "doubt"
    | "sources";
  note?: boolean;
  src?: Source;
  page?: number;
  item?: Review;
};
export type UI = {
  s: State;
  patch: (o: Partial<State>) => void;
  go: (p: Page) => void;
  open: (m: Modal | null) => void;
  toast: (m: string) => void;
  course: number;
  week: number;
  select: (c: number, w: number) => void;
  start: (ids: number[], origin: string) => void;
  record: (a: Attempt, session?: boolean) => void;
  reviewing: Review | null;
  revise: (i: Review) => void;
  updateReview: (i: Review, changes?: Partial<Review>) => void;
  cite: (page: number, id?: string) => void;
};
export const Context = createContext<UI>(null!);
export const useApp = () => useContext(Context);
export function Citation({
  page,
  id = "slides",
}: {
  page: number;
  id?: string;
}) {
  const { s, cite } = useApp();
  const src = s.sources.find((x) => x.id === id);
  return src?.selected ? (
    <button className="link" onClick={() => cite(page, id)}>
      {id === "notes" ? "My notes" : id === "sheet" ? "Worksheet" : "Lecture 7"}{" "}
      · p. {page}
    </button>
  ) : (
    <small>{src ? "Source deselected" : "Source removed"}</small>
  );
}
