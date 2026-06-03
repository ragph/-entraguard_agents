import { chromium, devices } from "playwright";
const OUT = "D:/Workspace/AGENT/scripts/shots";
const BASE = "http://localhost:5173";
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:1440,height:900} })).newPage();
const errors=[]; page.on("pageerror",e=>errors.push(e.message));
await page.goto(`${BASE}/login`,{waitUntil:"networkidle"});
await page.click('button:has-text("Agent · Carlos")'); await page.waitForURL("**/dashboard"); await page.waitForTimeout(1100);
const welcome = await page.locator('text=No earnings yet').count();
console.log("dashboard welcome state shown:", welcome>0);
await page.screenshot({ path: `${OUT}/empty-dashboard.png` });
// commissions empty copy
await page.goto(`${BASE}/commissions`,{waitUntil:"networkidle"}); await page.waitForTimeout(800);
const noComm = await page.locator('text=No commissions yet').count();
console.log("commissions 'No commissions yet':", noComm>0);
// filtered no-match path (search gibberish)
await page.fill('input[placeholder="Search by school or parent…"]', "zzzzz");
await page.waitForTimeout(600);
const noMatch = await page.locator('text=No matches').count();
console.log("filtered 'No matches':", noMatch>0);
await browser.close();
console.log(errors.length?("ERR:"+errors.join()):"NO ERRORS");
