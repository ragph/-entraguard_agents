import { chromium, devices } from "playwright";
const OUT = "D:/Workspace/AGENT/scripts/shots";
const BASE = "http://localhost:5173";
const browser = await chromium.launch();
// desktop light
const d = await (await browser.newContext({ viewport:{width:1440,height:900} })).newPage();
await d.goto(`${BASE}/login`,{waitUntil:"networkidle"}); await d.click('button:has-text("Admin")'); await d.waitForURL("**/dashboard"); await d.waitForTimeout(1000);
await d.screenshot({ path: `${OUT}/statcolor-light.png`, clip:{x:270,y:170,width:1120,height:170} });
// mobile dark
const m = await (await browser.newContext({ ...devices["iPhone 13"] })).newPage();
await m.goto(`${BASE}/login`,{waitUntil:"networkidle"}); await m.click('button:has-text("Admin")'); await m.waitForURL("**/dashboard");
await m.click('button[aria-label="Switch to dark mode"]'); await m.waitForTimeout(800);
await m.screenshot({ path: `${OUT}/mobile/m-statcolor-dark.png`, clip:{x:0,y:150,width:390,height:320} });
console.log("captured");
await browser.close();
