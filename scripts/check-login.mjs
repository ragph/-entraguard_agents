import { chromium } from "playwright";
const OUT = "D:/Workspace/AGENT/scripts/shots";
const BASE = "http://localhost:5173";

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push("UNCAUGHT: " + e.message));

await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/v2-09-login-demo-accounts.png` });
console.log("captured login");

// One-click demo: click the Agent · Ben card -> should sign in and land on dashboard
await page.click('button:has-text("Agent · Ben")');
await page.waitForURL("**/dashboard", { timeout: 8000 });
await page.waitForTimeout(800);
console.log("one-click demo login -> dashboard OK");

await browser.close();
console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
console.log("DONE");
