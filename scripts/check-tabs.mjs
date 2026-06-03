import { chromium, devices } from "playwright";
const OUT = "D:/Workspace/AGENT/scripts/shots/mobile";
const BASE = "http://localhost:5173";
const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices["iPhone 13"] });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push("UNCAUGHT: " + e.message));
await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.click('button:has-text("Admin")');
await page.waitForURL("**/dashboard");
await page.goto(`${BASE}/commissions`, { waitUntil: "networkidle" });
await page.waitForTimeout(700);
// crop the filter card area
await page.locator('.relative.max-w-xs, [placeholder="Search by school or parent…"]').first().scrollIntoViewIfNeeded().catch(()=>{});
await page.screenshot({ path: `${OUT}/m-tabs.png`, clip: { x: 0, y: 150, width: 390, height: 230 } });
console.log("captured m-tabs");
console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
await browser.close();
