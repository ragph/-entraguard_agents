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

// Schools page
await page.click('a[href="/schools"]');
await page.waitForTimeout(700);
await shot("v3-01-schools");

// Record a subscription
await page.click('a[href="/commissions"]');
await page.waitForTimeout(700);
const before = await page.locator("tbody tr").count();
await page.click('button:has-text("Record Subscription")');
await page.waitForTimeout(300);
await page.fill('#payer', 'Test Parent');
await page.locator('form button:has-text("Record Subscription")').click();
await page.waitForTimeout(900);
const after = await page.locator("tbody tr").count();
console.log(`commission rows: ${before} -> ${after} (expect +1, flat ₱39)`);
await shot("v3-02-commissions");

await browser.close();
console.log(errors.length ? "PAGE ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
