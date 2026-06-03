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

await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.click('button:has-text("Admin")');
await page.waitForURL("**/dashboard");
await page.waitForTimeout(1000);
await shot("dm-01-dashboard-light");

// toggle to dark via the topbar button
await page.click('button[aria-label="Switch to dark mode"]');
await page.waitForTimeout(800);
const isDark = await page.evaluate(() => document.documentElement.classList.contains("dark"));
console.log("dark class applied:", isDark);
await shot("dm-02-dashboard-dark");

await page.click('a[href="/commissions"]');
await page.waitForTimeout(800);
await shot("dm-03-commissions-dark");

// confirm full bleed: content container width ~ viewport minus sidebar(256)+padding(64)
const w = await page.evaluate(() => {
  const main = document.querySelector("main");
  return main ? main.firstElementChild?.getBoundingClientRect().width : 0;
});
console.log("content inner width (px):", Math.round(w));

await browser.close();
console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
