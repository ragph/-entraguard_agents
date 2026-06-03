import { chromium } from "playwright";
const OUT = "D:/Workspace/AGENT/scripts/shots";
const BASE = "http://localhost:5173";
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:1440,height:900} })).newPage();
const errors=[]; page.on("pageerror",e=>errors.push(e.message));
await page.goto(`${BASE}/login`,{waitUntil:"networkidle"});
await page.click('button:has-text("Admin")'); await page.waitForURL("**/dashboard");
// perform an action: approve a pending commission
await page.click('a[href="/commissions"]'); await page.waitForTimeout(700);
await page.locator('tbody').getByRole('button',{name:'Approve',exact:true}).first().click();
await page.waitForTimeout(700);
// go to audit log
await page.click('a[href="/audit"]'); await page.waitForTimeout(800);
const count = await page.locator('ul li').count();
const topAction = await page.locator('ul li').first().textContent();
console.log("audit entries:", count);
console.log("top entry:", JSON.stringify(topAction?.replace(/\s+/g," ").trim()));
await page.screenshot({ path: `${OUT}/admin-audit.png` });
// search filter
await page.fill('input[placeholder="Search action, target or actor…"]', "payout");
await page.waitForTimeout(1100);
console.log("after search 'payout', entries:", await page.locator('ul li').count());
await browser.close();
console.log(errors.length?("ERR:"+errors.join()):"NO ERRORS");
