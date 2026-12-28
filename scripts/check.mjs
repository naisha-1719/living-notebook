import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync(".qa", { recursive: true });
const base = process.argv[2] || "http://localhost:4173/";
const browser = await chromium.launch(
  process.platform === "win32" ? { channel: "msedge" } : {},
);
const errors = [];
async function test(width, height) {
  const context = await browser.newContext({
    viewport: { width, height },
    isMobile: width === 390,
    hasTouch: width === 390,
  });
  const p = await context.newPage();
  p.setDefaultTimeout(60000);
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  const btn = (name, x = p) =>
    x.getByRole("button", { name, exact: true }).first();
  const hit = async (name, x = p) => btn(name, x).click();
  const see = async (t) => p.getByText(t, { exact: false }).first().waitFor();
  const state = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("finbulls.living.v1")));
  async function check(name, shot = false) {
    await p.evaluate(() => document.fonts.ready);
    const body = await p.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(body <= width, name + " overflow " + body);
    if (shot)
      await p.screenshot({ path: ".qa/" + width + "-" + name + ".png" });
  }
  const mobile = width === 390,
    dialog = p.locator("dialog"),
    main = p.locator("main");
  async function nav(name) {
    if (mobile) await hit("Open navigation");
    await hit(name, p.locator("aside"));
  }
  try {
    const res = await p.goto(base, {
      waitUntil: "domcontentloaded",
      timeout: 50000,
    });
    assert.equal(res.status(), 200);
    await see("Today’s activities");
    await check("home", true);
    await p.keyboard.press("Control+k");
    await dialog.waitFor();
    await p.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await btn("Search notebook").focus();
    await p.keyboard.press("Tab");
    assert.ok(
      await p.evaluate(() => document.activeElement.matches(":focus-visible")),
    );
    console.log(width, "fresh dashboard");
    await hit("Import my notes", main);
    await see("Page 1 of 1");
    await check("import", true);
    const original = await (
      await p.request.get(new URL("govind.pdf", base).href)
    ).body();
    assert.equal(original.subarray(0, 4).toString(), "%PDF");
    await hit("Confirm import");
    await see("Page 1 of 1");
    await hit("Create Living Notes");
    await see("Save enhanced view");
    await check("comparison", true);
    await hit("Accept");
    await hit("Edit");
    await p
      .getByLabel("Edit suggestion")
      .fill("Check which way the slope points.");
    await hit("Save edit");
    await hit("Dismiss");
    await hit("Restore suggestion");
    await hit("Save enhanced view");
    await hit("Original");
    await see("Page 1 of 1");
    await hit("Compare");
    const download = p.waitForEvent("download");
    await p.locator(".viewer a").click();
    const { readFileSync } = await import("node:fs");
    assert.deepEqual(readFileSync(await (await download).path()), original);
    await hit("Try the graph");
    assert.equal(await p.locator(".plot").count(), 0);
    await p
      .getByText("Oscillates with growing updates", { exact: false })
      .first()
      .click();
    await hit("Submit prediction");
    await check("lab", true);
    for (const a of [0.1, 0.5, 0.75, 1.1]) {
      await hit(String(a));
      assert.ok(
        (await p.getByTestId("value").innerText()).includes(
          (2 * (1 - 2 * a) ** 6).toFixed(4),
        ),
      );
      await hit("Reset", main);
      await hit("Next iteration");
      assert.ok(
        (await p.getByTestId("value").innerText()).includes(
          (2 * (1 - 2 * a)).toFixed(4),
        ),
      );
    }
    await hit("Play");
    await hit("Pause");
    await hit("Lecture 7 · p. 4");
    await see("Page 4 of 5");
    await p.waitForFunction(
      () => document.querySelector("dialog img")?.naturalWidth > 500,
    );
    await check("citation", true);
    await hit("Close", dialog);
    console.log(width, "notes, graph and PDF citation");
    await nav("Home");
    await hit("Start from course material", main);
    await see("Page 1 of 5");
    await hit("Confirm import");
    await hit("Start practice");
    await check("question", true);
    await p.locator(".answers button").nth(1).click();
    await hit("Submit answer");
    await see("Correct · Independent");
    await hit("Next question");
    await hit("Hint");
    await p.locator(".answers button").first().click();
    await hit("Submit answer");
    await hit("Next question");
    await hit("Show explanation");
    await hit("View results");
    await check("summary", true);
    await hit("Schedule days 1, 7, 30");
    assert.deepEqual(
      (await state()).sessions[0].attempts.map((a) => a.mode),
      ["Independent", "Hint-assisted", "Viewed directly"],
    );
    await nav("Learning Studio");
    await p.locator(".card").click();
    await see("Answer");
    await hit("For review");
    await hit("Next card");
    await hit("Remembered");
    await hit("Concept map");
    await hit("Convergence");
    await see("A sequence converges");
    await check("map", true);
    await hit("Quiz", main);
    await hit("Start quiz");
    await p.locator(".answers button").nth(2).click();
    await hit("Submit answer");
    await see("Correct · Independent");
    await p.reload();
    await see("Today’s activities");
    assert.equal((await state()).statuses[0], "For review");
    assert.equal((await state()).saved, true);
    await nav("Review queue");
    await check("reviews", true);
    await hit("Reschedule");
    await hit("Day 30");
    await hit("Save date");
    await hit("Start review");
    await hit("Check recall");
    await hit("Complete review");
    await see("Reviewed · Revisit loss functions");
    await hit("Dismiss", main);
    await nav("My courses");
    await p.locator(".course").first().click();
    await hit("Week 2");
    await see("Predict a response");
    await hit("Week 5");
    await check("course", true);
    await hit("Import file");
    await p.locator("input[type=file]").setInputFiles("public/worksheet.pdf");
    await hit("Confirm import");
    await btn("Remove worksheet.pdf").waitFor();
    await p.reload();
    await nav("My courses");
    await p
      .locator(".source .plain")
      .filter({ hasText: /^worksheet[.]pdf/ })
      .first()
      .click();
    await see("Page 1 of 1");
    await hit("Close", dialog);
    await hit("Remove worksheet.pdf");
    await hit("Remove source", dialog);
    await nav("Settings");
    await p.locator("select").selectOption("Tamil");
    await p.getByRole("checkbox", { name: "Low-data mode" }).check();
    await check("settings");
    await hit("Reset demo", main);
    await hit("Reset demo", dialog);
    await see("Today’s activities");
    const clean = await state();
    assert.equal(clean.history.length, 0);
    assert.equal(clean.created, false);
    assert.equal(clean.language, "English");
    assert.equal(clean.sources.length, 3);
    console.log(width, "PASS");
  } catch (e) {
    console.log(
      width,
      e.message,
      await p
        .locator("body")
        .innerText()
        .then((s) => s.slice(-450)),
    );
    await p.screenshot({ path: ".qa/" + width + "-error.png" });
    errors.push(width + " failed");
  } finally {
    await context.close();
  }
}
try {
  for (const v of [
    [1440, 900],
    [1024, 768],
    [390, 844],
  ])
    await test(...v);
} finally {
  await browser.close();
}
assert.deepEqual(errors, []);
