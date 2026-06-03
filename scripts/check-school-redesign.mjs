import { chromium, devices } from "playwright";
const OUT = "D:/Workspace/AGENT/scripts/shots";
const BASE = "http://localhost:5173";
const browser = await chromium.launch();

// mobile
const m = await browser.newContext({ ...devices["iPhone 13"] });
const mp = await m.newPage();
const errors = [];
mp.on("pageerror", (e) => errors.push("UNCAUGHT: " + e.message));
await mp.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await mp.click('button:has-text("Admin")');
await mp.waitForURL("**/dashboard");
await mp.goto(`${BASE}/schools/sc-3`, { waitUntil: "networkidle" });
await mp.waitForTimeout(900);
await mp.screenshot({ path: `${OUT}/mobile/m-school-redesign.png` });
const ov = await mp.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1);
console.log("mobile no-overflow:", ov);

// desktop
const d = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const dp = await d.newPage();
dp.on("pageerror", (e) => errors.push("UNCAUGHT(desktop): " + e.message));
await dp.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await dp.click('button:has-text("Admin")');
await dp.waitForURL("**/dashboard");
await dp.goto(`${BASE}/schools/sc-3`, { waitUntil: "networkidle" });
await dp.waitForTimeout(900);
await dp.screenshot({ path: `${OUT}/sc-desktop-redesign.png` });

await browser.close();
console.log(errors.length ? "PAGE ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
