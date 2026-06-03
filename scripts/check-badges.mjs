import { chromium } from "playwright";
const OUT = "D:/Workspace/AGENT/scripts/shots";
const BASE = "http://localhost:5173";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push("UNCAUGHT: " + e.message));
const shot = async (n) => { await page.screenshot({ path: `${OUT}/${n}.png` }); console.log("captured", n); };

await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.click('button:has-text("Admin")');
await page.waitForURL("**/dashboard");
await page.click('a[href="/commissions"]');
await page.waitForTimeout(800);
await shot("bd-01-commissions-light");

await page.click('button[aria-label="Switch to dark mode"]');
await page.waitForTimeout(600);
await shot("bd-02-commissions-dark");

await browser.close();
console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
