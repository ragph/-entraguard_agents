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
await page.click('a[href="/schools"]');
await page.waitForTimeout(600);
await page.locator('tbody tr:has-text("San Roque") td').first().click();
await page.waitForURL("**/schools/**", { timeout: 5000 });
await page.waitForTimeout(900);
console.log("navigated to:", page.url());
console.log("title:", await page.title());
const firstRows = await page.locator("tbody tr").count();
console.log("first page rows (expect 10):", firstRows);
await shot("sp-01-school-page");

await page.click('button:has-text("Load more")');
await page.waitForTimeout(700);
console.log("after load more (expect 20):", await page.locator("tbody tr").count());

// deep-link test: reload the detail URL directly
const url = page.url();
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(900);
const deepLinkRows = await page.locator("tbody tr").count();
console.log("after direct reload of detail URL, rows:", deepLinkRows, "(deep-link works if >0)");

await browser.close();
console.log(errors.length ? "PAGE ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
