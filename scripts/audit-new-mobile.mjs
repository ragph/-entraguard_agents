import { chromium, devices } from "playwright";
const OUT = "D:/Workspace/AGENT/scripts/shots/mobile";
const BASE = "http://localhost:5173";
const browser = await chromium.launch();
const page = await (await browser.newContext({ ...devices["iPhone 13"] })).newPage();
const errors=[]; page.on("pageerror",e=>errors.push(e.message));
async function ov(label){const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:window.innerWidth}));console.log(`${m.sw>m.iw+1?"⚠ OVERFLOW":"ok"}  ${label} (${m.sw}/${m.iw})`);}
await page.goto(`${BASE}/login`,{waitUntil:"networkidle"});
await page.click('button:has-text("Admin")'); await page.waitForURL("**/dashboard");
await page.goto(`${BASE}/reports`,{waitUntil:"networkidle"}); await page.waitForTimeout(900);
await ov("reports"); await page.screenshot({ path: `${OUT}/m-reports.png`, fullPage:true });
await page.goto(`${BASE}/settings`,{waitUntil:"networkidle"}); await page.waitForTimeout(700);
await ov("settings"); await page.screenshot({ path: `${OUT}/m-settings.png` });
await browser.close();
console.log(errors.length?("ERR:"+errors.join()):"NO ERRORS");
