import { memo } from "react";
import {
  W,
  H,
  ink,
  documentText,
  bodyOrigin,
  type Mark,
  type Sheet,
} from "./paper";
import "@fontsource/caveat/latin-500.css";
import "@fontsource/caveat/latin-600.css";
export function plain(m: Mark) {
  if (m.text) return m.text;
  function extract(v: any): string {
    return (
      v?.text || v?.attrs?.latex || v?.content?.map(extract).join(" ") || ""
    );
  }
  return extract(m.rich);
}
export const Vector = memo(function Vector({
  m,
  light,
  selected = false,
  thumb = false,
}: {
  m: Mark;
  light: boolean;
  selected?: boolean;
  thumb?: boolean;
}) {
  const { x, y, w, h, kind, size } = m,
    c = kind === "Highlighter" ? m.color : ink(m.color, light),
    angle = Math.atan2(h, w);
  const a = Math.min(Math.hypot(w, h) * 0.38, 12 + size * 2);
  const left = Math.min(0, w),
    top = Math.min(0, h),
    width = Math.abs(w),
    height = Math.abs(h);
  const geometry =
    kind === "Line" || kind === "Arrow"
      ? "M0 0L" +
        w +
        " " +
        h +
        (kind === "Line"
          ? ""
          : " M" +
            (w - a * Math.cos(angle - 0.5)) +
            " " +
            (h - a * Math.sin(angle - 0.5)) +
            " L" +
            w +
            " " +
            h +
            " " +
            (w - a * Math.cos(angle + 0.5)) +
            " " +
            (h - a * Math.sin(angle + 0.5)))
      : kind === "Triangle"
        ? "M" + w / 2 + " 0L0 " + h + " " + w + " " + h + "Z"
        : m.ink;
  return (
    <g
      data-mark={m.id}
      transform={"translate(" + x + " " + y + ") rotate(" + (m.turn || 0) + ")"}
      className={selected ? "picked" : ""}
      fill="none"
      stroke={c}
      strokeWidth={size}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {kind === "Sample" || kind === "Text" ? (
        <text
          y={size}
          fontFamily={kind === "Sample" ? "Caveat" : "DM Sans Variable"}
          fontSize={size}
          fontWeight={kind === "Sample" ? 500 : 450}
          fill={c}
          stroke="none"
        >
          {plain(m).slice(0, 80)}
        </text>
      ) : kind === "Image" ? (
        <image href={m.src} width={width} height={height} />
      ) : kind === "Rectangle" ? (
        <rect x={left} y={top} width={width} height={height} />
      ) : kind === "Ellipse" ? (
        <ellipse cx={w / 2} cy={h / 2} rx={width / 2} ry={height / 2} />
      ) : (
        <>
          <path
            d={geometry}
            fill={
              m.ink && m.ink.endsWith("Z") && kind !== "Triangle" && size === 0
                ? c
                : "none"
            }
            opacity={
              kind === "Highlighter" ? 0.34 : kind === "Pencil" ? 0.72 : 1
            }
            strokeDasharray={kind === "Pencil" ? "1.2 1.7" : undefined}
          />
          {!thumb && (
            <path
              d={geometry}
              stroke="transparent"
              strokeWidth={Math.max(14, size)}
            />
          )}
        </>
      )}
      {selected && (
        <rect
          x={left - 5}
          y={top - 5}
          width={width + 10}
          height={height + 10}
          stroke="#ab97f5"
          strokeDasharray="6 4"
          strokeWidth={2}
          pointerEvents="none"
        />
      )}
    </g>
  );
});
export function PageArt({ page }: { page: Sheet }) {
  const preview = documentText(page.body)
    .split("\n")
    .flatMap((line) => line.match(/.{1,48}/gu) || [""])
    .slice(0, 25);
  const offset = page.marks.length || page.source ? bodyOrigin(page) : 0;
  return (
    <svg
      className={"miniPage " + (page.light ? "lightPaper" : "")}
      viewBox={
        "0 0 " +
        W +
        " " +
        (page.body ? Math.max(H, offset + preview.length * 40 + 80) : H)
      }
      aria-hidden="true"
    >
      {page.source && (
        <text x={85} y={230} fill="#656679" fontSize={120}>
          p. {page.source.num}
        </text>
      )}
      {page.body &&
        preview.map((line, i) => (
          <text
            key={i}
            x={60}
            y={offset + 74 + i * 40}
            fontSize={29}
            fill={page.light ? "#25272e" : "#f3f3f7"}
          >
            {line}
          </text>
        ))}
      {page.marks.map((m) => (
        <Vector key={m.id} m={m} light={page.light} thumb />
      ))}
    </svg>
  );
}
