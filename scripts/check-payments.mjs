import { chromium } from "playwright";
const OUT = "D:/Workspace/AGENT/scripts/shots";
const BASE = "http://localhost:5173";
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:1440,height:900} })).newPage();
const errors=[]; page.on("pageerror",e=>errors.push(e.message));
await page.goto(`${BASE}/login`,{waitUntil:"networkidle"});
await page.click('button:has-text("Admin")'); await page.waitForURL("**/dashboard");
await page.click('a[href="/payments"]'); await page.waitForTimeout(900);
console.log("payment rows:", await page.locator('tbody tr').count());
await page.screenshot({ path: `${OUT}/admin-payments.png` });
// Refund first row that has a Refund button
await page.locator('tbody tr').filter({ has: page.getByRole('button',{name:/Refund/}) }).first().getByRole('button',{name:/Refund/}).click();
await page.waitForTimeout(300);
await page.click('button:has-text("Refund subscription")');
await page.waitForTimeout(900);
console.log("rows now showing Refunded:", await page.locator('tbody').getByText('Refunded').count());
// audit
await page.click('a[href="/audit"]'); await page.waitForTimeout(800);
const top = await page.locator('ul li').first().textContent();
console.log("audit top includes 'Refunded':", top?.includes("Refunded"));
await browser.close();
console.log(errors.length?("ERR:"+errors.join()):"NO ERRORS");
