import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync(".qa", { recursive: true });
const b = await chromium.launch(
  process.platform === "win32" ? { channel: "msedge" } : {},
);
const p = await b.newPage({
  viewport: { width: 1440, height: 900 },
  hasTouch: true,
});
p.setDefaultTimeout(60000);
const base = process.argv[2] || "http://localhost:5175/";
const btn = (name, area = p) =>
  area.getByRole("button", { name, exact: true }).first();
const hit = (name, area) => btn(name, area).click();
const dialog = p.locator("dialog[open]").last();
const paper = p.locator(".pageText .tiptap");
const key = (k) => p.keyboard.press(k);
const type = (t) => p.keyboard.type(t);
const save = async () => {
  await key("Control+s");
  await p.waitForFunction(
    () => document.querySelector(".saveNote")?.innerText.trim() === "Saved",
  );
};
const errors = [];
p.on("pageerror", (e) => {
  console.error(e);
  errors.push(e.message);
});
p.on("response", (r) => {
  if (r.status() >= 400) errors.push(r.url());
});
async function snap(name) {
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: ".qa/hybrid-" + name + ".png" });
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    "Overflow " + name,
  );
}
async function reload() {
  await save();
  await p.reload({ timeout: 60000 });
  await p.locator(".inkPage").or(btn("Open note")).first().waitFor();
  if (!(await p.locator(".inkPage").count())) await hit("Open note");
  await paper.waitFor();
}
async function enterMath(block) {
  await hit("Equation");
  await dialog.locator("input").fill("\\theta^2");
  if (block) await dialog.locator("select").selectOption("block");
  await hit("Insert", dialog);
  await paper
    .locator(block ? "div.inlineEquation .katex" : "span.inlineEquation .katex")
    .first()
    .waitFor();
}
try {
  await p.goto(base, { timeout: 60000 });
  await hit("Open note");
  await p.locator(".inkLayer>g").first().waitFor({ state: "attached" });
  const ink = p.locator(".inkLayer>g");
  const original = await ink.count();
  await hit("Typing");
  await paper.click();
  await type("Class notes");
  await key("Enter");
  await key("Control+b");
  await type("Important");
  await key("Control+b");
  await key("Control+i");
  await type("example");
  await key("Control+i");
  await key("Control+u");
  await type("underlined");
  await key("Control+u");
  for (const tag of ["strong", "em", "u"])
    assert.ok(await paper.locator(tag).count(), tag);
  await key("Enter");
  await type("undo this");
  await key("Control+z");
  assert.ok(!(await paper.textContent()).includes("undo this"));
  await key("Control+Shift+z");
  assert.ok((await paper.textContent()).includes("undo this"));
  await key("Enter");
  await enterMath(false);
  await enterMath(true);
  await key("Control+End");
  await hit("Table");
  await dialog.locator("[name=rows]").fill("4");
  await dialog.locator("[name=cols]").fill("2");
  await hit("Insert", dialog);
  assert.equal(await paper.locator("tr").count(), 4);
  await paper.locator("td").first().click();
  await type("Learning rate");
  await hit("Table");
  await hit("Add column", dialog);
  assert.equal(await paper.locator("th").count(), 3);
  assert.ok((await paper.textContent()).includes("Learning rate"));
  await key("Control+End");
  await key("Enter");
  await hit("Link");
  await dialog.locator("input").fill("javascript:alert(1)");
  await hit("Insert", dialog);
  await dialog.getByText(/full http/).waitFor();
  await dialog.locator("input").fill("https://example.org/");
  await hit("Insert", dialog);
  await key("Control+End");
  await key("Enter");
  await paper.evaluate((el) => {
    const data = new DataTransfer();
    data.setData(
      "text/html",
      '<p onclick="alert(1)"><b>Copied</b><a href="javascript:alert(1)">danger</a><img src="bad" onerror="alert(1)"><script>unsafe</script></p>',
    );
    el.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData: data,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  await paper.getByText("Copied", { exact: true }).first().waitFor();
  // ProseMirror adds its own empty separator image after inline atoms.
  assert.deepEqual(
    await paper
      .locator(
        "script,[onclick],img:not(.ProseMirror-separator),a[href^=javascript]",
      )
      .evaluateAll((nodes) => nodes.map((n) => n.outerHTML)),
    [],
  );
  await key("Control+End");
  await key("Enter");
  await hit("Code block");
  await dialog.locator("select").selectOption("sql");
  await hit("Insert", dialog);
  await type("SELECT 1");
  assert.equal(
    await paper.locator("code.language-sql").textContent(),
    "SELECT 1",
  );
  await key("Control+End");
  await key("Control+Enter");
  await p.locator(".writeTools input[type=file]").setInputFiles({
    name: "pixel.png",
    mimeType: "image/png",
    buffer: await p.screenshot({ clip: { x: 0, y: 0, width: 60, height: 60 } }),
  });
  await paper.locator("img[alt='pixel.png']").waitFor({ state: "attached" });
  await reload();
  assert.ok((await paper.textContent()).includes("Learning rate"));
  assert.equal(await paper.locator(".katex").count(), 2);
  assert.equal(await paper.locator("img[alt='pixel.png']").count(), 1);
  console.log(
    "Document formatting, shortcuts, math, table edits, image, code, safe paste and storage passed",
  );
  await hit("Handwriting");
  assert.equal(await ink.count(), original);
  await hit("Typing");
  await hit("Typed example");
  await paper.getByText("My doubt").waitFor();
  await snap("sample");
  await hit("Hybrid");
  await hit("Highlighter");
  await p.waitForTimeout(250);
  const rect = await paper.locator("h1").boundingBox();
  await p.mouse.move(rect.x, rect.y + rect.height * 0.6);
  await p.mouse.down();
  await p.mouse.move(rect.x + 165, rect.y + rect.height * 0.6, { steps: 10 });
  await p.mouse.up();
  assert.equal(await ink.count(), 1);
  await hit("Undo");
  assert.equal(await ink.count(), 0);
  await hit("Redo");
  assert.equal(await ink.count(), 1);
  await hit("Type");
  await paper.locator("h1").click();
  await key("End");
  await type(" session");
  await hit("Draw");
  await reload();
  assert.equal(await ink.count(), 1);
  assert.ok((await paper.textContent()).includes("session"));
  await snap("overlay");
  await hit("Typing");
  await hit("Duplicate page");
  await paper.locator("h1").click();
  await key("End");
  await type(" copy");
  await hit("Previous page");
  assert.ok(!(await paper.textContent()).includes("copy"));
  await hit("Create Living Notes");
  await p.locator(".splitView").waitFor();
  await paper.getByText("My doubt").waitFor();
  await hit("Enhanced notes");
  await hit("Side by side");
  await hit("My original notes");
  await hit("New page");
  assert.equal(await paper.textContent(), "");
  for (const [width, height] of [
    [1024, 768],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height });
    await paper.tap({ position: { x: 65, y: 86 } });
    await type(" Touch notes ");
    await snap(String(width));
  }
  await p.keyboard.insertText("Long classroom paragraph. ".repeat(220));
  assert.ok((await paper.boundingBox()).height > 1160);
  await reload();
  assert.ok((await paper.textContent()).length > 5000);
  assert.deepEqual(errors, []);
  console.log(
    "Ink, sample, history, reload, duplication, original/enhanced/compare, touch layouts and long notes passed",
    base,
  );
} catch (e) {
  await p.screenshot({ path: ".qa/hybrid-failure.png" });
  throw e;
} finally {
  await b.close();
}
