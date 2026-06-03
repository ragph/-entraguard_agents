import { chromium } from "playwright";
const OUT = "D:/Workspace/AGENT/scripts/shots";
const BASE = "http://localhost:5173";

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push("UNCAUGHT: " + e.message));

const shot = async (n) => { await page.screenshot({ path: `${OUT}/${n}.png`, fullPage: true }); console.log("captured", n); };

await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.waitForTimeout(1200); // let webfonts settle
await shot("rd-01-login");

await page.click('button:has-text("Admin")');
await page.waitForURL("**/dashboard", { timeout: 8000 });
await page.waitForTimeout(1200);
await shot("rd-02-dashboard");

await page.click('a[href="/commissions"]');
await page.waitForTimeout(900);
await shot("rd-03-commissions");

await page.click('a[href="/agents"]');
await page.waitForTimeout(800);
await shot("rd-04-agents");

// mobile dashboard
await page.click('a[href="/dashboard"]');
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(800);
await shot("rd-05-dashboard-mobile");

await browser.close();
console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
console.log("DONE");
