import type { JSONContent } from "@tiptap/core";
import DOMPurify from "dompurify";

export function webLink(value: string) {
  try {
    return /^https?:\/\/[^\s]+$/i.test(value) && !!new URL(value).hostname;
  } catch {
    return false;
  }
}

export function cleanPaste(html: string) {
  const content = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      "p",
      "div",
      "h1",
      "h2",
      "h3",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "s",
      "del",
      "blockquote",
      "ol",
      "ul",
      "li",
      "mark",
      "a",
      "pre",
      "code",
      "br",
      "hr",
      "table",
      "tbody",
      "thead",
      "tr",
      "td",
      "th",
    ],
    ALLOWED_ATTR: ["href"],
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
    RETURN_DOM_FRAGMENT: true,
  });
  if (!content) return "";
  content.querySelectorAll("[href]").forEach((a) => {
    if (!webLink(a.getAttribute("href") || "")) a.removeAttribute("href");
  });
  const wrapper = document.createElement("div");
  wrapper.append(content);
  return wrapper.innerHTML;
}

export function gradientExample(): JSONContent {
  const text = (text: string) => ({ type: "text", text });
  const heading = (level: number, s: string) => ({
    type: "heading",
    attrs: { level },
    content: [text(s)],
  });
  const paragraph = (s: string) => ({ type: "paragraph", content: [text(s)] });
  return {
    type: "doc",
    content: [
      heading(1, "Gradient Descent"),
      paragraph(
        "Gradient descent is an iterative optimisation algorithm used to minimise a differentiable loss function.",
      ),
      heading(2, "Update rule"),
      {
        type: "blockEquation",
        attrs: {
          latex: "\\theta_{t+1} = \\theta_t - \\alpha\\nabla J(\\theta_t)",
        },
      },
      paragraph("Where"),
      {
        type: "bulletList",
        content: [
          "θ represents the model parameter.",
          "α represents the learning rate.",
          "∇J represents the gradient of the loss function.",
        ].map((s) => ({ type: "listItem", content: [paragraph(s)] })),
      },
      heading(2, "Learning rate"),
      {
        type: "table",
        content: [
          ["Learning rate", "Behaviour"],
          ["Small", "Slow convergence"],
          ["Appropriate", "Stable convergence"],
          ["Excessively large", "May cause divergence"],
        ].map((row, i) => ({
          type: "tableRow",
          content: row.map((s) => ({
            type: i ? "tableCell" : "tableHeader",
            content: [paragraph(s)],
          })),
        })),
      },
      heading(2, "My doubt"),
      paragraph(
        "Why does gradient descent oscillate and diverge when the learning rate is excessively large?",
      ),
    ],
  };
}
