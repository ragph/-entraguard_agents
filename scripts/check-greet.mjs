import { chromium } from "playwright";
const OUT = "D:/Workspace/AGENT/scripts/shots";
const BASE = "http://localhost:5173";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport:{width:1440,height:900} });
const page = await ctx.newPage();
const errors=[]; page.on("pageerror",e=>errors.push(e.message));
// Agent dashboard — greeting + colored chart
await page.goto(`${BASE}/login`,{waitUntil:"networkidle"});
await page.click('button:has-text("Agent · Ana")'); await page.waitForURL("**/dashboard");
await page.waitForTimeout(1200);
const title = await page.locator("h1").first().textContent();
console.log("agent dashboard title:", JSON.stringify(title));
await page.screenshot({ path: `${OUT}/greet-agent.png`, clip:{x:270,y:90,width:1120,height:640} });
// Admin — should stay "Dashboard"
await page.locator('button[aria-label="Account menu"]').click(); await page.waitForTimeout(300);
await page.locator('text=Log out').click(); await page.waitForURL("**/login");
await page.click('button:has-text("Admin")'); await page.waitForURL("**/dashboard"); await page.waitForTimeout(800);
const adminTitle = await page.locator("h1").first().textContent();
console.log("admin dashboard title:", JSON.stringify(adminTitle));
await browser.close();
console.log(errors.length?("ERR:"+errors.join()):"NO ERRORS");
