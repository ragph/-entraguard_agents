import { chromium } from "playwright";
const OUT = "D:/Workspace/AGENT/scripts/shots";
const BASE = "http://localhost:5173";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.click('button:has-text("Admin")'); await page.waitForURL("**/dashboard");
await page.goto(`${BASE}/payouts`, { waitUntil: "networkidle" });
await page.waitForTimeout(600);
await page.locator("tbody tr").first().click();
// mid-animation frame (~120ms into a 300ms slide)
await page.waitForTimeout(120);
await page.screenshot({ path: `${OUT}/slide-mid.png` });
// settled
await page.waitForTimeout(400);
const box = await page.locator('[role="dialog"]').last().boundingBox();
console.log("settled panel right edge:", box ? Math.round(box.x+box.width) : "?", "(viewport 1440)");
await browser.close();
