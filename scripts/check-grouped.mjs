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
await page.waitForTimeout(900);
// dashboard recent (scroll to bottom)
await page.evaluate(() => document.querySelector("main")?.scrollTo(0, 99999));
await page.waitForTimeout(500);
await page.screenshot({ path: `${OUT}/m-dash-recent-v2.png` });
console.log("captured dashboard recent");
// commissions grouped
await page.goto(`${BASE}/commissions`, { waitUntil: "networkidle" });
await page.waitForTimeout(900);
await page.screenshot({ path: `${OUT}/m-commissions-grouped.png` });
console.log("captured commissions grouped");
console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
await browser.close();
