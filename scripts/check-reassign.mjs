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
const selectsInList = await page.locator("tbody select").count();
console.log("selects in schools list (expect 0):", selectsInList);
await shot("ra-01-schools-list-clean");

await page.locator('tbody tr').first().click();
await page.waitForURL("**/schools/**");
await page.waitForTimeout(800);
const reassignSelect = await page.locator('#held-by').count();
console.log("reassign select on detail page (expect 1):", reassignSelect);
await shot("ra-02-detail-with-reassign");

await browser.close();
console.log(errors.length ? "PAGE ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
