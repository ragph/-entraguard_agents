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

// SUCCESS toast (dark): admin approves a commission
await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.click('button:has-text("Admin")');
await page.waitForURL("**/dashboard");
await page.click('button[aria-label="Switch to dark mode"]');
await page.click('a[href="/commissions"]');
await page.waitForTimeout(700);
// row action button only (exact "Approve", not the "Approved" filter tab)
await page.locator('tbody').getByRole('button', { name: 'Approve', exact: true }).first().click();
await page.waitForTimeout(700);
const successToast = await page.locator('text=Commission approved').count();
await shot("ts-01-success-dark");
console.log("success toast visible:", successToast > 0);

// ERROR toast (light): agent requests payout above balance
await page.click('button[aria-label="Switch to light mode"]');
await page.click('button[aria-label="Log out"]');
await page.waitForURL("**/login");
await page.click('button:has-text("Agent · Ana")');
await page.waitForURL("**/dashboard");
await page.click('a[href="/payouts"]');
await page.waitForTimeout(700);
await page.fill('#amount', '999999');
await page.click('button:has-text("Request")');
await page.waitForTimeout(700);
const errToast = await page.locator('text=exceeds available balance').count();
await shot("ts-02-error-light");
console.log("error toast visible:", errToast > 0);

await browser.close();
console.log(errors.length ? "PAGE ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
