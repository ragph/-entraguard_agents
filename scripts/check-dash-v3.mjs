import { chromium } from "playwright";
const OUT = "D:/Workspace/AGENT/scripts/shots";
const BASE = "http://localhost:5173";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push("UNCAUGHT: " + e.message));
const shot = async (n) => { await page.screenshot({ path: `${OUT}/${n}.png`, fullPage: true }); console.log("captured", n); };

// Admin aggregate dashboard
await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.click('button:has-text("Admin")');
await page.waitForURL("**/dashboard");
await page.waitForTimeout(1100);
await shot("dash-v3-admin");

// Agent (Ana) dashboard — scoped to her schools' subscriptions
await page.click('button[aria-label="Log out"]');
await page.waitForURL("**/login");
await page.click('button:has-text("Agent · Ana")');
await page.waitForURL("**/dashboard");
await page.waitForTimeout(1100);
await shot("dash-v3-agent");

await browser.close();
console.log(errors.length ? "PAGE ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
