// Films the link-preview picture (1200 x 630) from the site's own roof at dusk.
import { chromium } from "playwright";
import { preview } from "vite";
const server = await preview({ preview: { port: 4177, host: "127.0.0.1", strictPort: true } });
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL, args: (process.env.BROWSER_ARGS ?? "").split(" ").filter(Boolean) });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.addInitScript(() => localStorage.setItem("sky", "dusk"));
await page.goto("http://127.0.0.1:4177/");
await page.addStyleTag({ content: ".header, .roof__card .actions, .roof__card p:not(.roof__line) { display: none !important } .roof { height: 630px !important; min-height: 0 !important } .roof__card { width: auto !important; bottom: 72px !important; left: 54px !important } .roof__line { font-size: 45px !important; white-space: nowrap }" });
await page.waitForTimeout(5200);
await page.screenshot({ path: "public/social-preview-v6.png" });
await browser.close();
server.httpServer.close(() => process.exit(0));
