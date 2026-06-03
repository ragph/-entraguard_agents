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

// Agents row -> detail
await page.click('a[href="/agents"]');
await page.waitForTimeout(600);
await page.locator("tbody tr").first().click();
await page.waitForURL("**/agents/**", { timeout: 5000 });
await page.waitForTimeout(700);
console.log("agent row -> ", page.url());

// School row -> drawer
await page.click('a[href="/schools"]');
await page.waitForTimeout(600);
await page.locator('tbody tr:has-text("St. Mary") td').first().click();
await page.waitForTimeout(900);
const schoolDrawer = await page.locator('text=Subscribed parents').count();
console.log("school drawer open:", schoolDrawer > 0);
await shot("rc-01-school-drawer");

// School row: clicking the agent select should NOT open the drawer (stopPropagation)
await page.keyboard.press("Escape");
await page.waitForTimeout(400);

// Payout row -> drawer
await page.click('a[href="/payouts"]');
await page.waitForTimeout(600);
await page.locator("tbody tr").first().click();
await page.waitForTimeout(700);
const payoutDrawer = await page.locator('text=Withdrawal request details').count();
console.log("payout drawer open:", payoutDrawer > 0);
await shot("rc-02-payout-drawer");

await browser.close();
console.log(errors.length ? "PAGE ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
