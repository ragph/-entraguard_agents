import { chromium } from "playwright";
const OUT = "D:/Workspace/AGENT/scripts/shots";
const BASE = "http://localhost:5173";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push("UNCAUGHT: " + e.message));
await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.click('button:has-text("Admin")');
await page.waitForURL("**/dashboard");
await page.waitForTimeout(600);
// crop the top-right user area
await page.locator('button[aria-label="Account menu"]').screenshot({ path: `${OUT}/chip-01-user-area.png` });
console.log("captured chip-01-user-area");
console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
await browser.close();
