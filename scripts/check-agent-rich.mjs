import { chromium, devices } from "playwright";
const OUT = "D:/Workspace/AGENT/scripts/shots";
const BASE = "http://localhost:5173";
const browser = await chromium.launch();
const errors=[];
// Desktop — Ben Cruz (has schools + activity)
const d = await (await browser.newContext({ viewport:{width:1440,height:1100} })).newPage();
d.on("pageerror",e=>errors.push("D:"+e.message));
await d.goto(`${BASE}/login`,{waitUntil:"networkidle"});
await d.click('button:has-text("Admin")'); await d.waitForURL("**/dashboard");
await d.goto(`${BASE}/agents/ag-ben`,{waitUntil:"networkidle"}); await d.waitForTimeout(900);
console.log("perf snapshot rendered:", await d.locator('text=Schools').first().isVisible());
console.log("schools-held card rendered:", await d.locator('text=Schools Held').isVisible());
console.log("payout details card rendered:", await d.locator('text=Payout Details').isVisible());
console.log("recent activity card rendered:", await d.locator('text=Recent Activity').isVisible());
console.log("activity entries:", await d.locator('text=Recent Activity').locator('..').locator('ul li').count());
await d.screenshot({ path: `${OUT}/agent-detail-rich.png`, fullPage:true });
// Mobile
const m = await (await browser.newContext({ ...devices["iPhone 13"] })).newPage();
m.on("pageerror",e=>errors.push("M:"+e.message));
await m.goto(`${BASE}/login`,{waitUntil:"networkidle"});
await m.click('button:has-text("Admin")'); await m.waitForURL("**/dashboard");
await m.goto(`${BASE}/agents/ag-ben`,{waitUntil:"networkidle"}); await m.waitForTimeout(900);
const ov = await m.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1);
console.log("mobile no overflow:", ov);
await m.screenshot({ path: `${OUT}/mobile/m-agent-rich.png`, fullPage:true });
await browser.close();
console.log(errors.length?("ERR:"+errors.join()):"NO ERRORS");
