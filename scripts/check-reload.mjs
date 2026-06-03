import { chromium } from "playwright";
const OUT = "D:/Workspace/AGENT/scripts/shots";
const BASE = "http://localhost:5173";

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push("UNCAUGHT: " + e.message));

// log in
await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.click('button:has-text("Admin")');
await page.waitForURL("**/dashboard");
await page.waitForTimeout(900);

// THE BUG REPRO: hard reload while authenticated
await page.reload({ waitUntil: "networkidle" });
await page.waitForTimeout(1200);

const hasError = await page.locator('text=Something went wrong').count().catch(() => 0);
const hasEarnings = await page.locator('text=Total Earnings').count();
await page.screenshot({ path: `${OUT}/rd-06-after-reload.png` });

console.log("after reload -> 'Something went wrong' present:", hasError);
console.log("after reload -> dashboard rendered (Total Earnings):", hasEarnings > 0);

// also reload on a table page
await page.click('a[href="/commissions"]');
await page.waitForTimeout(700);
await page.reload({ waitUntil: "networkidle" });
await page.waitForTimeout(1000);
const commErr = await page.locator('text=Something went wrong').count();
console.log("reload on commissions -> error present:", commErr);

await browser.close();
console.log(errors.length ? "PAGE ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
console.log("DONE");
