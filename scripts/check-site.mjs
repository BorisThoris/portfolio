// Opens the built site the way visitors do and fails on anything they would trip over:
// console errors, sideways scroll, missing pictures, accessibility faults, dead controls,
// motion that ignores the visitor's settings, and frames that cost too much.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { AxeBuilder } from "@axe-core/playwright";
import { chromium } from "playwright";
import { preview } from "vite";

const base = process.env.SITE_URL ?? "http://127.0.0.1:4176";
const server = process.env.SITE_URL ? null : await preview({ preview: { port: 4176, host: "127.0.0.1", strictPort: true } });
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL, args: (process.env.BROWSER_ARGS ?? "").split(" ").filter(Boolean) });
const problems = [];
const run = async (name, run) => { try { await run(); console.log(`ok    ${name}`); } catch (error) { problems.push(name); console.log(`FAIL  ${name}\n      ${String(error.message).split("\n").slice(0, 6).join("\n      ")}`); } };
// Checks that only look at a page share the browser, four at a time. Those that measure time
// or motion run alone afterwards, so a busy neighbour cannot change their answer.
const together = [], alone = [];
const check = (name, body) => void together.push([name, body]), timed = (name, body) => void alone.push([name, body]);
const open = async (path, { width = 1440, height = 900, sky, ...options } = {}) => {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700, ...options });
  if (sky) await context.addInitScript((value) => localStorage.setItem("sky", value), sky);
  const page = await context.newPage(), errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error" && !/status of 404/.test(message.text())) errors.push(message.text()); });
  page.on("response", (response) => { if (response.status() >= 400 && response.url().startsWith(base) && response.url() !== base + path) errors.push(`${response.status()} ${response.url()}`); });
  await page.goto(base + path, { waitUntil: "load" });
  await page.locator("main").first().waitFor();
  return { page, errors, close: () => context.close() };
};
const walk = (page) => page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) { scrollTo(0, y); await new Promise((done) => setTimeout(done, 60)); } });
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const axe = async (page) => { const { violations } = await new AxeBuilder({ page }).exclude("iframe").analyze(); assert.deepEqual(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`), []); };

const all = JSON.parse(await fs.readFile("src/project-data.json", "utf8")).map((project) => project.slug);
const excluded = new Set(JSON.parse(await fs.readFile("src/repo-analysis.json", "utf8")).filter((row) => row.showcaseTier === "excluded").map((row) => row.slug));
const slugs = all.filter((slug) => !excluded.has(slug));

for (const [width, height, sky] of [[390, 844, "night"], [768, 1024, "day"], [1440, 900, "day"], [1440, 900, "night"], [1920, 1080, "dusk"]])
  check(`home at ${width} by ${sky}`, async () => {
    const { page, errors, close } = await open("/", { width, height, sky, reducedMotion: "reduce" });
    await walk(page);
    assert.ok(await sideways(page) <= 0, `scrolls ${await sideways(page)}px sideways`);
    const broken = await page.evaluate(() => [...document.images].filter((image) => image.complete && !image.naturalWidth).map((image) => image.src));
    assert.deepEqual(broken, []);
    const covered = await page.evaluate(() => { scrollTo(0, 0); return document.querySelector(".roof__card").getBoundingClientRect().top; });
    assert.ok(covered > 60, "the card leaves the sign no room");
    await axe(page);
    assert.deepEqual(errors, []);
    await close();
  });

check(`all ${slugs.length} project pages, on a phone and a desktop`, async () => {
  const queue = slugs.flatMap((slug) => [[slug, 390], [slug, 1440]]), faults = [];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let job; (job = queue.shift());) {
      const [slug, width] = job, { page, errors, close } = await open(`/projects/${slug}`, { width, reducedMotion: "reduce" });
      await page.locator(".project__head h1").waitFor();
      await walk(page);
      const wide = await sideways(page);
      if (wide > 0) faults.push(`${slug} at ${width}: ${wide}px sideways`);
      if (errors.length) faults.push(`${slug} at ${width}: ${errors[0]}`);
      await close();
    }
  }));
  assert.deepEqual(faults, []);
});
for (const path of ["/projects/voicedrift", "/projects/dynamic-damage", "/projects/bbeats", "/projects/weighted-draw-engine", "/projects/boris-rep", "/projects/helloword", "/cv-print", "/no-such-room"])
  check(`accessibility of ${path}`, async () => { const { page, close } = await open(path, { sky: "day", reducedMotion: "reduce" }); await page.waitForTimeout(400); await axe(page); await close(); });

check("every room paints, and a press or a key changes it", async () => {
  const { page, close } = await open("/", { reducedMotion: "reduce" });
  const views = page.locator(".rooms .pixel-view button"), switches = page.locator(".rooms .picture__switch");
  assert.equal(await page.locator(".rooms .picture img").count(), 11);
  const shapes = await page.locator(".rooms .picture").evaluateAll((frames) => frames.map((frame) => (frame.clientWidth / frame.clientHeight).toFixed(1)));
  assert.deepEqual([...new Set(shapes)], ["1.8"], "a frame is not 16:9");
  for (let i = 0; i < 11; i++) await switches.nth(i).click();
  assert.equal(await views.count(), 11);
  for (let i = 0; i < 11; i++) {
    const view = views.nth(i);
    await view.scrollIntoViewIfNeeded(); await page.waitForTimeout(150);
    const look = () => view.locator("canvas").evaluate((canvas) => { const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height); let sum = 0; const seen = new Set(); for (let k = 0; k < data.length; k += 4) { const c = data[k] | (data[k + 1] << 8) | (data[k + 2] << 16); seen.add(c); sum = (sum * 31 + c) | 0; } return { sum, colours: seen.size }; });
    const before = await look();
    assert.ok(before.colours > 8, `room ${i} is blank`);
    await view.focus(); await page.keyboard.press("Enter");
    assert.notEqual((await look()).sum, before.sum, `room ${i} ignored the key`);
  }
  await close();
});
timed("screenshots arrive in cells and end sharp", async () => {
  const { page, close } = await open("/");
  await page.locator("#projects").evaluate((node) => node.scrollIntoView());
  await page.waitForFunction(() => { const first = document.querySelector(".rooms .picture"); return first.querySelector("img").naturalWidth > 1000 && first.querySelector("canvas").hidden; }, null, { timeout: 5000 });
  await close();
});
timed("held motion is held, and the switch lets it go", async () => {
  const { page, close } = await open("/", { reducedMotion: "reduce" });
  const roof = () => page.locator(".roof > canvas").evaluate((canvas) => canvas.toDataURL());
  const first = await roof(); await page.waitForTimeout(500);
  assert.equal(await roof(), first);
  await page.getByRole("button", { name: "Hold all motion" }).click(); await page.waitForTimeout(2500);
  assert.notEqual(await roof(), first);
  await close();
});
check("search, filters, lift, menu and deep links work", async () => {
  const { page, close } = await open("/", { reducedMotion: "reduce" });
  await page.getByLabel("Search projects").fill("babylon");
  await page.waitForFunction(() => document.querySelectorAll("#everything .windows li").length === 1);
  await page.getByLabel("Search projects").fill("");
  await page.getByRole("button", { name: "Released" }).click();
  assert.ok(await page.locator("#everything .windows li").count() > 5);
  await page.locator(".lift a").nth(2).click(); await page.waitForTimeout(300);
  assert.ok(Math.abs(await page.locator("#problems").evaluate((node) => node.getBoundingClientRect().top)) < 120);
  assert.equal(await page.locator(".lift a[aria-current]").count(), 1);
  await close();
  const deep = await open("/#bobball-ragdoll", { reducedMotion: "reduce" });
  assert.ok(await deep.page.locator("#bobball-ragdoll").evaluate((node) => node.open));
  await deep.close();
  const phone = await open("/", { width: 390, height: 844, reducedMotion: "reduce" });
  await phone.page.getByRole("button", { name: "Menu" }).click();
  await phone.page.getByRole("navigation", { name: "Site" }).getByText("Work", { exact: true }).click();
  await phone.page.waitForTimeout(300);
  assert.ok(Math.abs(await phone.page.locator("#work").evaluate((node) => node.getBoundingClientRect().top)) < 120);
  await phone.close();
  const old = await open("/projects/voxshift");
  await old.page.waitForURL(/\/projects\/voicedrift\/?$/); await old.close();
});
timed("painting costs under 8 ms a frame on the roof and among the rooms", async () => {
  const { page, close } = await open("/");
  await page.waitForTimeout(4000);
  for (const button of await page.locator(".rooms .picture__switch").all()) await button.click();
  const session = await page.context().newCDPSession(page); await session.send("Performance.enable");
  const script = async () => Object.fromEntries((await session.send("Performance.getMetrics")).metrics.map((metric) => [metric.name, metric.value])).ScriptDuration;
  for (const where of ["#roof", ".room:nth-child(3)"]) {
    await page.locator(where).evaluate((node) => node.scrollIntoView()); await page.waitForTimeout(700);
    const start = await script(); await page.waitForTimeout(3000);
    const each = ((await script() - start) * 1000) / 90;
    console.log(`      ${where}: ${each.toFixed(1)} ms of script a frame at 30 frames a second`);
    assert.ok(each < 8, `${where} costs ${each.toFixed(1)} ms`);
  }
  await close();
});

await Promise.all(Array.from({ length: 4 }, async () => { for (let job; (job = together.shift());) await run(...job); }));
for (const job of alone) await run(...job);

await browser.close();
if (server) await new Promise((done) => server.httpServer.close(done));
console.log(problems.length ? `\n${problems.length} failed: ${problems.join("; ")}` : "\nEverything passed.");
process.exit(problems.length ? 1 : 0);
