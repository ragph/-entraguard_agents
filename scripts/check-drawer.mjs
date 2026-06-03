import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const OUT = "D:/Workspace/AGENT/scripts/shots";
mkdirSync(OUT, { recursive: true });
const BASE = "http://localhost:5173";

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
page.on("console", (m) => { if (m.type() === "error") console.log("PAGE ERROR:", m.text()); });
page.on("pageerror", (e) => console.log("UNCAUGHT:", e.message));

await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.fill("#email", "admin@acp.dev");
await page.fill("#password", "password123");
await page.click('button[type="submit"]');
await page.waitForURL("**/dashboard");
await page.click('a[href="/commissions"]');
await page.waitForTimeout(900);

// Click the first row (a PENDING commission — Dela Cruz Mart ₱900) to open the drawer.
await page.locator("tbody tr").first().click();
await page.waitForTimeout(900); // mock latency + render
await page.screenshot({ path: `${OUT}/08-commission-detail-drawer.png` });
console.log("captured drawer");

await browser.close();
console.log("DONE");
