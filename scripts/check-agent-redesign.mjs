import { chromium, devices } from "playwright";
const OUT = "D:/Workspace/AGENT/scripts/shots";
const BASE = "http://localhost:5173";
const browser = await chromium.launch();
const errors = [];
// mobile
const m = await browser.newContext({ ...devices["iPhone 13"] });
const mp = await m.newPage(); mp.on("pageerror", e=>errors.push("M:"+e.message));
await mp.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await mp.click('button:has-text("Admin")'); await mp.waitForURL("**/dashboard");
await mp.goto(`${BASE}/agents/ag-ana`, { waitUntil: "networkidle" }); await mp.waitForTimeout(900);
const ov = await mp.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1);
console.log("mobile no-overflow:", ov);
await mp.screenshot({ path: `${OUT}/mobile/m-agent-redesign.png` });
// desktop
const d = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const dp = await d.newPage(); dp.on("pageerror", e=>errors.push("D:"+e.message));
await dp.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await dp.click('button:has-text("Admin")'); await dp.waitForURL("**/dashboard");
await dp.goto(`${BASE}/agents/ag-ana`, { waitUntil: "networkidle" }); await dp.waitForTimeout(900);
await dp.screenshot({ path: `${OUT}/agent-desktop-redesign.png` });
await browser.close();
console.log(errors.length ? "ERRORS:\n"+errors.join("\n") : "NO PAGE ERRORS");
