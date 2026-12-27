// Render small, same-origin previews directly from the actual handouts.
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { createCanvas } from "@napi-rs/canvas";
import fs from "node:fs";
for (const name of ["govind", "lecture-7", "worksheet"]) {
  const doc = await getDocument({
    data: new Uint8Array(fs.readFileSync("public/" + name + ".pdf")),
    standardFontDataUrl:
      process.cwd().replaceAll("\\", "/") +
      "/node_modules/pdfjs-dist/standard_fonts/",
  }).promise;
  for (let i = 1; i <= doc.numPages; i++) {
    const p = await doc.getPage(i);
    for (const scale of [1, 2]) {
      const viewport = p.getViewport({ scale });
      const canvas = createCanvas(viewport.width, viewport.height);
      await p.render({
        canvasContext: canvas.getContext("2d"),
        viewport,
        background: "white",
      }).promise;
      fs.writeFileSync(
        "public/" + name + "-" + i + "-" + scale + ".webp",
        canvas.toBuffer("image/webp", 90),
      );
    }
  }
  await doc.destroy();
}
