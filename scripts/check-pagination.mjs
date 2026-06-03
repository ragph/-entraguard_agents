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
await page.click('a[href="/schools"]');
await page.waitForTimeout(700);

// open San Roque (the big school) via its name cell
await page.locator('tbody tr:has-text("San Roque") td').first().click();
await page.waitForTimeout(900);
const firstCount = await page.locator('.divide-y > li').count();
console.log("first page rows (expect 10):", firstCount);
await shot("pg-01-first-page");

// Load more
await page.click('button:has-text("Load more")');
await page.waitForTimeout(700);
const afterMore = await page.locator('.divide-y > li').count();
console.log("after load more (expect 20):", afterMore);

// Search
await page.fill('input[placeholder="Search parent or reference…"]', "Andrea");
await page.waitForTimeout(700);
const searchCount = await page.locator('.divide-y > li').count();
console.log("search 'Andrea' rows (expect 1):", searchCount);
await shot("pg-02-search");

await browser.close();
console.log(errors.length ? "PAGE ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
