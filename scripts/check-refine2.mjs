import { chromium } from "playwright";
const OUT = "D:/Workspace/AGENT/scripts/shots";
const BASE = "http://localhost:5173";
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:1440,height:900} })).newPage();
const errors=[]; page.on("pageerror",e=>errors.push(e.message));
await page.goto(`${BASE}/login`,{waitUntil:"networkidle"});
await page.waitForTimeout(900);
console.log("login tab title:", JSON.stringify(await page.title()));
await page.screenshot({ path: `${OUT}/refine-login.png` });
// agent dashboard to see clean chart axis
await page.click('button:has-text("Agent · Ana")'); await page.waitForURL("**/dashboard"); await page.waitForTimeout(1000);
await page.screenshot({ path: `${OUT}/refine-chart.png`, clip:{x:270,y:330,width:900,height:420} });
await browser.close();
console.log(errors.length?("ERR:"+errors.join()):"NO ERRORS");
