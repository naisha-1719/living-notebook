import PDF from "pdfkit";
import fs from "node:fs";
function create(name) {
  const pdf = new PDF({
    size: [600, 740],
    margin: 0,
    info: { Title: name, Author: "Finbulls3.0 · Fictional teaching material" },
  });
  pdf.pipe(fs.createWriteStream("public/" + name + ".pdf"));
  return pdf;
}
const pen = create("govind");
for (let y = 55; y < 740; y += 43)
  pen.moveTo(0, y).lineTo(600, y).lineWidth(0.65).stroke("#cbdbea");
pen.moveTo(57, 0).lineTo(57, 740).stroke("#ecb8af");
pen.registerFont(
  "hand",
  "node_modules/@fontsource/kalam/files/kalam-latin-400-normal.woff",
);
pen.registerFont(
  "title",
  "node_modules/@fontsource/caveat/files/caveat-latin-600-normal.woff",
);
function write(x, y, t, sz = 26, tilt = -1, font = "hand", color = "#233e80") {
  pen
    .save()
    .rotate(tilt, { origin: [x, y] })
    .font(font)
    .fontSize(sz)
    .fillColor(color);
  for (let ch of t) {
    if (ch === "θ" || ch === "α") {
      pen
        .save()
        .translate(x, y + sz * 0.46)
        .scale(sz / 26)
        .lineWidth(1.9)
        .lineCap("round");
      if (ch === "θ")
        pen.path("M8 0C0 0 -2 24 6 22 C12 22 17 -1 8 0 M2 11L12 10");
      else pen.path("M17 6C10 18 0 25 2 14 C5 3 12 3 13 14 Q14 22 18 18");
      pen.stroke(color).restore();
      x += sz * 0.76;
    } else {
      pen.text(ch, x, y, { lineBreak: false });
      x += pen.widthOfString(ch);
    }
  }
  pen.restore();
}
write(70, 19, "ML    /    Lec 7", 22, 0.6);
write(465, 20, "wk 5", 23, -3);
write(79, 55, "Gradient Descent", 45, -2, "title");
pen
  .path("M76 108Q186 100 359 99 M110 111L314 104")
  .lineWidth(2)
  .stroke("#254997");
write(78, 143, "- move against the gradient", 26, -1.7);
write(111, 217, "J(θ) = θ²", 34, -2);
write(336, 228, "slope = 2θ", 23, 3);
write(74, 309, "θ(next) = θ - α x gradient", 31, -1);
pen
  .path("M70 315L70 360 517 355 518 307 72 313")
  .lineWidth(1.6)
  .stroke("#497b9c");
write(83, 398, "α = learning rate", 27, 1);
write(145, 444, "controls step size", 26, -2);
write(77, 519, "large α  ...  may overshoot!", 27, -1);
write(94, 610, "why does divergence happen ?", 32, -3, "title", "#af403c");
pen.path("M95 657Q218 647 436 640").lineWidth(1.4).stroke("#af403c");
pen.end();
function sheet(name, pages) {
  const d = create(name);
  pages.forEach(([title, subtitle, formula, body, prompt], i) => {
    if (i) d.addPage();
    const text = (s, x, y, size, bold = false, ink = "#1c3335", width = 500) =>
      d
        .font(bold ? "Helvetica-Bold" : "Helvetica")
        .fontSize(size)
        .fillColor(ink)
        .text(s, x, y, { width, lineGap: 6 });
    text(
      "CS301    /    MACHINE LEARNING FOUNDATIONS",
      42,
      42,
      13,
      true,
      "#0b6557",
    );
    text(
      name === "worksheet"
        ? "WEEK 5     /     PRACTICE WORKSHEET"
        : "WEEK 5     /     LECTURE 7     /     GRADIENT DESCENT",
      42,
      97,
      12,
      true,
      "#526466",
    );
    text(title, 42, 138, 30, true);
    text(subtitle, 42, 206, 18);
    d.roundedRect(40, 300, 520, 83, 8).fill("#e2f2ea");
    text(formula, 60, 329, 19, true, "#10594f", 488);
    text(body, 42, 418, 17);
    text("CHECK YOUR THINKING", 42, 560, 12, true, "#6a5093");
    text(prompt, 42, 589, 16);
    text("Fictional course material    /    Finbulls3.0", 42, 689, 12);
    text(String(i + 1), 535, 689, 13, true);
  });
  d.end();
}
sheet("lecture-7", [
  [
    "Minimising a loss",
    "Optimisation searches for parameter values that reduce a cost. Our example uses one real parameter, theta.",
    "J(theta) = theta²",
    "The square is non-negative and vanishes only at zero. The minimum is therefore zero at theta = 0.",
    "Which two parameter values give a loss of 9?",
  ],
  [
    "Direction and step size",
    "The gradient of a loss in one dimension is its derivative. Here it is twice the parameter.",
    "Gradient = 2 theta     |     Step length = 2a |theta|",
    "We write a for the positive learning rate (alpha). Subtracting a times the gradient moves opposite the slope. A sufficiently small step decreases loss away from zero.",
    "If the gradient is negative, which direction does the parameter move?",
  ],
  [
    "One update",
    "At theta = 2 the gradient is 4. Multiply it by the learning rate, then subtract that product from theta.",
    "Next theta = theta - a (2 theta)",
    "With a = 0.1, the step length is 0.4 and the next value is 1.6. At a zero gradient the parameter stays fixed. A stationary point need not minimise a general loss.",
    "Can a flat point also be a maximum?",
  ],
  [
    "Check the prediction",
    "For a nonzero starting value, each iteration multiplies the distance to zero by the absolute value of the same factor.",
    "Next theta = (1 - 2a) theta",
    "For 0 < a < 1 the distance shrinks. At 0.5 we reach zero in one step. At 0.75 the factor is -0.5. At 1 it is -1. At 1.1 it is -1.2, so theta alternates and grows in magnitude.",
    "Compare the first six steps at a = 0.75 and a = 1.10. Why does crossing the minimum alone fail to predict divergence?",
  ],
  [
    "A different quadratic",
    "Scaling and shifting the loss can change the step size and the location of the minimum. Let c be positive.",
    "J(w) = c (w - b)²     |     Gradient = 2c (w - b)",
    "The minimum is at b. Subtract the scaled derivative from w. If c doubles, halve the learning rate to preserve the same update for fixed w and b.",
    "With b = 4, c = 1 and w = 1, try one step at a = 0.5.",
  ],
]);
sheet("worksheet", [
  [
    "Practice independently",
    "Use the rule from Lecture 7. Write down the slope and the signed update separately before checking your answer.",
    "J(theta) = theta²     |     Initial theta = 2",
    "1. Calculate the next value when alpha is 0.1.\n2. At theta = -3, which direction will a small step take?\n3. Change the loss to (w - 4)². Try alpha = 0.5 from w = 1.",
    "How would doubling the loss change the gradient? Find a new learning rate that preserves the original update.",
  ],
]);
