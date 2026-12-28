import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync(".qa", { recursive: true });
const base = process.argv[2] || "http://localhost:5175/";
const b = await chromium.launch(
  process.platform === "win32" ? { channel: "msedge" } : {},
);
try {
  const p = await b.newPage({
    viewport: { width: 1440, height: 900 },
    hasTouch: true,
  });
  const errors = [];
  p.setDefaultTimeout(14000);
  p.on("pageerror", (e) => {
    console.log("Browser error", e);
    errors.push(e.message);
  });
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const btn = (name, area = p) =>
    area.getByRole("button", { name, exact: true }).first();
  const hit = (name, area = p) => btn(name, area).click();
  const main = p.locator("main"),
    dialog = p.locator("dialog[open]").last(),
    stage = p.locator(".inkPage");
  async function snap(name) {
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: ".qa/new-" + name + ".png" });
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Overflow on " + name,
    );
  }
  const count = () => p.locator(".inkLayer>g").count();
  async function xy(x, y) {
    const r = await stage.boundingBox();
    return [r.x + (r.width * x) / 920, r.y + (r.height * y) / 1160];
  }
  async function drag(x, y, u, v) {
    await p.mouse.move(...(await xy(x, y)));
    await p.mouse.down();
    await p.mouse.move(...(await xy(u, v)), { steps: 10 });
    await p.mouse.up();
  }
  async function click(x, y) {
    await p.mouse.click(...(await xy(x, y)));
  }
  async function saved() {
    await p.waitForFunction(
      () => document.querySelector(".saveNote")?.innerText.trim() === "Saved",
    );
  }
  async function create(title) {
    await dialog.locator("input:not([type=number])").first().fill(title);
    await hit("Create", dialog);
  }
  try {
    await p.goto(base, { timeout: 60000 });
    await btn("Open note").waitFor();
    await snap("dashboard");
    await hit("Open note");
    await stage.waitFor();
    await snap("editor");
    const original = await count();
    await drag(330, 265, 423, 319);
    assert.equal(await count(), original + 1);
    await hit("Undo");
    assert.equal(await count(), original);
    await hit("Redo");
    assert.equal(await count(), original + 1);
    await hit("Eraser");
    await click(375, 291);
    assert.equal(await count(), original);
    await hit("Highlighter");
    await drag(90, 262, 288, 260);
    await hit("Pencil");
    await drag(341, 119, 352, 161);
    for (const [i, tool] of [
      "Rectangle",
      "Ellipse",
      "Triangle",
      "Line",
      "Arrow",
    ].entries()) {
      await hit(tool);
      await drag(44 + i * 90, 464, 96 + i * 90, 488);
    }
    assert.equal(await count(), original + 7);
    await hit("Select");
    await drag(73, 465, 89, 435);
    await hit("Page thumbnails");
    await hit("Page 2", main);
    await hit("Page 1", main);
    await hit("Page thumbnails");
    await hit("New page");
    await hit("Paper settings");
    await dialog.locator("select").selectOption("Grid");
    await dialog.locator("input").check();
    await hit("Done", dialog);
    assert.equal(await stage.getAttribute("data-paper"), "Grid");
    await hit("Text");
    await click(100, 67);
    const editor = p.locator(".typing .tiptap");
    await editor.waitFor();
    await p.keyboard.type("Gradient and slope");
    await p.keyboard.press("Control+a");
    await hit("Bold");
    assert.equal(
      await editor.locator("strong").innerText(),
      "Gradient and slope",
    );
    await p.keyboard.press("End");
    await hit("Equation");
    await dialog.locator("input").fill("x^2");
    await hit("Insert", dialog);
    await editor.locator(".katex").waitFor();
    await snap("text");
    await hit("Done", main);
    await hit("Duplicate page");
    await hit("Delete page");
    await hit("Confirm deletion", dialog);
    await hit("Zoom in");
    await hit("Zoom out");
    await hit("Focus mode");
    await hit("Exit focus mode");
    await hit("Save note");
    await saved();
    await p.reload();
    await hit("Open note");
    await stage.waitFor();
    assert.equal(await stage.getAttribute("data-paper"), "Grid");
    await p.locator(".textBox strong").waitFor();
    await hit("Previous page", main);
    assert.equal(await count(), original + 7);
    console.log(
      "Ink, erasing, shapes, history, rich text, equations and pages passed",
    );
    await hit("Select");
    await click(164, 253);
    await hit("Explain selection");
    await p.locator(".inlineBlock").first().waitFor();
    await hit("Accept");
    await hit("Collapse block");
    await hit("Expand block");
    await hit("Remove block");
    await hit("Create Living Notes");
    await snap("living");
    assert.equal(await p.locator(".plot").count(), 0);
    await hit("0.75");
    await p.locator("#lab .answers button").nth(2).click();
    await hit("Submit prediction");
    await p.locator("#lab .correct").waitFor();
    await hit("Enhanced notes");
    await p.locator("#lab").scrollIntoViewIfNeeded();
    await snap("lab");
    await hit("My original notes");
    assert.equal(await count(), original + 7);
    await hit("Schedule revision");
    await hit("Add to queue", dialog);
    await hit("Ask a doubt");
    await dialog
      .locator("textarea")
      .fill("Why does the gradient change direction?");
    await hit("Save doubt", dialog);
    await hit("Review queue", p.locator("aside"));
    await main
      .getByText("Why does the gradient change direction?")
      .first()
      .waitFor();
    await hit("My notebooks", p.locator("aside"));
    await p.getByLabel("Search notes").fill("Gradient and slope");
    await hit("Duplicate note", main);
    await btn("Save note").waitFor();
    await hit("My notebooks", p.locator("aside"));
    await hit("Move note", main);
    await dialog.locator("select").first().selectOption("2");
    await hit("Move", dialog);
    await hit("My notebooks", p.locator("aside"));
    await hit("Delete note", main);
    await hit("Delete permanently", dialog);
    await hit("New notebook", main);
    await create("Private notes");
    await hit("Rename notebook", main);
    await dialog.locator("input").fill("Renamed book");
    await hit("Save", dialog);
    await hit("New note", main);
    await create("Scratch sheet");
    await stage.waitFor();
    await p.locator("input[type=file]").setInputFiles(".qa/new-text.png");
    await stage.locator("image").waitFor();
    await hit("New course", p.locator("aside"));
    await create("Digital Systems");
    await main.getByText("Digital Systems", { exact: true }).first().waitFor();
    await hit("My courses", p.locator("aside"));
    await p
      .locator(".source .plain")
      .filter({ hasText: "Lecture 7.pdf" })
      .first()
      .click();
    await hit("Next page", dialog);
    await hit("Annotate", dialog);
    await stage.locator("img").waitFor();
    await hit("Highlighter");
    await drag(94, 236, 350, 235);
    await saved();
    await snap("annotation");
    await hit("Settings", p.locator("aside"));
    await p.getByRole("checkbox", { name: "Light mode" }).check();
    await p.reload();
    await p.locator(".day").waitFor();
    await snap("light");
    await hit("Reset demo", p.locator("aside"));
    await hit("Reset demo", dialog);
    await p.locator(".night").waitFor();
    await hit("Open note");
    await stage.waitFor();
    assert.equal(await count(), original);
    console.log(
      "Studio, review, library, annotation, light mode and reset passed",
    );
    for (const width of [1024, 390]) {
      await p.setViewportSize({ width, height: width === 390 ? 844 : 768 });
      await p.reload();
      await hit("Open note");
      await stage.waitFor();
      await snap("editor" + width);
      const n = await count();
      await p.touchscreen.tap(...(await xy(330, 200)));
      assert.equal(await count(), n + 1);
      await hit("Create Living Notes");
      await snap("compare" + width);
      await hit("Enhanced notes");
      await snap("enhanced" + width);
    }
    assert.deepEqual(errors, []);
    console.log("Tablet and mobile touch input passed");
  } catch (e) {
    await p.screenshot({ path: ".qa/new-fail.png" });
    throw e;
  }
} finally {
  await b.close();
}
