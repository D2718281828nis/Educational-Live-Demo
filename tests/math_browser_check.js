// End-to-end checks for the Σ Math & Harness section (#math). Run: node tests/math_browser_check.js
// Requires the development-only Playwright dependency and `npx playwright install chromium --no-shell`.
"use strict";
var http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
var { chromium } = require("playwright");
var root = path.join(__dirname, "..");
var mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".woff2": "font/woff2" };
var server = http.createServer(function (request, response) {
  var pathname;
  try { pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname); }
  catch (e) { response.writeHead(400).end(); return; }
  if (pathname.indexOf("/Educational-Live-Demo/") === 0) pathname = pathname.slice("/Educational-Live-Demo".length);
  if (pathname.endsWith("/")) pathname += "index.html";
  if (pathname.endsWith("/version.json")) { response.writeHead(200, { "Content-Type": "application/json" }).end("{}"); return; }
  if (pathname.endsWith("/favicon.ico")) { response.writeHead(204).end(); return; }
  var filename = path.resolve(root, "." + pathname);
  if (filename.indexOf(root + path.sep) !== 0 || !fs.existsSync(filename) || !fs.statSync(filename).isFile()) { response.writeHead(404).end(); return; }
  response.writeHead(200, { "Content-Type": mime[path.extname(filename)] || "application/octet-stream" });
  fs.createReadStream(filename).pipe(response);
});
var failures = [];
async function test(name, fn) {
  try { await fn(); console.log("ok   " + name); }
  catch (error) { failures.push(name + ": " + error.message); console.log("FAIL " + name + "\n     " + error.stack); }
}
function arlText(page) { return page.locator("#math-M1 .mh-out b").first().textContent(); }

(async function () {
  await new Promise(function (resolve) { server.listen(0, "127.0.0.1", resolve); });
  var base = "http://127.0.0.1:" + server.address().port, prefix = base + "/Educational-Live-Demo/";
  var browser = await chromium.launch({ headless: true, channel: "chromium", executablePath: process.env.CHROMIUM_EXECUTABLE || undefined });
  var context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await context.addInitScript(function () { try { localStorage.setItem("eld-lang", "en"); } catch (e) {} });
  var page = await context.newPage();
  var errors = [], external = [];
  page.on("pageerror", function (error) { errors.push(error.message); });
  page.on("console", function (message) { if (message.type() === "error") errors.push(message.text()); });
  page.on("request", function (request) { if (request.url().indexOf(base) !== 0) external.push(request.url()); });

  await test("section loads after #s2, is linked from the table of contents and from s2", async function () {
    await page.goto(prefix + "#math", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(function () { return document.getElementById("math") && document.getElementById("math").dataset.ready === "true"; });
    var order = await page.evaluate(function () { var m = document.getElementById("math"); return [m.previousElementSibling && m.previousElementSibling.id, m.nextElementSibling && m.nextElementSibling.id]; });
    assert.deepStrictEqual(order, ["s2", "s3"]);
    assert(await page.locator('a[href="#math"]').count() >= 1, "toc link");
    assert(await page.locator('#s2 a.mh-jump[href^="#math-"]').count() >= 9, "s2 jump links");
  });

  await test("every card initialises and KaTeX renders without errors", async function () {
    await page.evaluate(function () { window.MathUI.initAll(); });
    await page.waitForTimeout(300);
    var cards = await page.locator("#math .mh-card").count();
    assert(cards >= 11, "cards " + cards);
    assert(await page.locator("#math .katex").count() > 40, "KaTeX output");
    assert.strictEqual(await page.locator("#math .katex-error").count(), 0, "katex-error elements");
    assert.strictEqual(await page.locator("#math .mh-tex code").count(), 0, "fallback <code> formulas");
  });

  await test("M1: moving the r slider changes the ARL₀ readout and the live formula", async function () {
    var before = await arlText(page), live0 = await page.locator("#math-M1 .mh-live-tex").getAttribute("data-live");
    assert(/ARL₀ = μ3\(/.test(before), before);
    await page.locator('#math-M1 input[data-key="r"]').fill("5");
    await page.waitForTimeout(100);
    var after = await arlText(page), live1 = await page.locator("#math-M1 .mh-live-tex").getAttribute("data-live");
    assert.notStrictEqual(after, before, "ARL₀ readout unchanged");
    assert(/ARL₀ = μ5\(/.test(after), after);
    assert.notStrictEqual(live1, live0, "live formula unchanged");
    await page.locator('#math-M1 input[data-key="r"]').fill("3");
  });

  await test("M9 runs its grid and reports ℛ(c)", async function () {
    await page.locator("#math-M9 button").filter({ hasText: /Run the grid/ }).click();
    await page.waitForFunction(function () { return document.getElementById("math").dataset.m9 === "done"; }, null, { timeout: 30000 });
    assert(/ℛ\(c\) = \d+ \/ \d+/.test(await page.locator("#math-M9 .mh-out").textContent()));
  });

  await test("harness: a broken rule is caught by a handler", async function () {
    await page.locator('#math-H input[data-fault="fP1"]').check();
    await page.locator("#math-H button").filter({ hasText: /Run the toy pipeline/ }).click();
    await page.waitForFunction(function () { return document.getElementById("math").dataset.harness === "done"; }, null, { timeout: 10000 });
    assert(/single_channel_cannot_localize/.test(await page.locator("#math-H .mh-faults").textContent()));
  });

  await test("EN/RU switch changes labels, decimal separators and formulas", async function () {
    var en = await page.locator("#math-M1 .mh-out").textContent();
    assert(/0\.001/.test(en), en);
    assert(await page.locator("#math-M1").getByText("Values in My Research Work").isVisible());
    await page.locator('button[data-set-lang="ru"]').first().click();
    await page.waitForTimeout(200);
    var ru = await page.locator("#math-M1 .mh-out").textContent();
    assert(/0,001/.test(ru) && !/0\.001/.test(ru), ru);
    assert(/окон/.test(ru), "RU label");
    var ann = await page.locator("#math-M1 .mh-live-tex annotation").first().textContent();
    assert(ann.indexOf("{,}") >= 0, "RU decimal comma in TeX: " + ann);
    assert.strictEqual(await page.locator("#math .katex-error").count(), 0);
    await page.locator('button[data-set-lang="en"]').first().click();
    await page.waitForTimeout(200);
    assert(/0\.001/.test(await page.locator("#math-M1 .mh-out").textContent()));
  });

  await test("360 px layout has no horizontal overflow", async function () {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.waitForTimeout(200);
    assert.strictEqual(await page.evaluate(function () { return document.documentElement.scrollWidth; }), 360);
    await page.setViewportSize({ width: 1280, height: 900 });
  });

  await test("no console errors and no runtime network requests outside the site", async function () {
    assert.deepStrictEqual(errors, []);
    assert.deepStrictEqual(external, []);
  });

  await browser.close();
  server.close();
  if (failures.length) { console.error("\n" + failures.length + " failure(s):\n" + failures.join("\n")); process.exit(1); }
  console.log("\nall math browser checks passed");
})().catch(function (error) { console.error(error); process.exit(1); });
