import { chromium } from "playwright";
import { existsSync } from "node:fs";
const OUT = "D:/Workspace/AGENT/scripts/shots";
const DL = "D:/Workspace/AGENT/scripts/downloads";
const BASE = "http://localhost:5173";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push("UNCAUGHT: " + e.message));
const shot = async (n) => { await page.screenshot({ path: `${OUT}/${n}.png` }); console.log("captured", n); };

await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.click('button:has-text("Admin")');
await page.waitForURL("**/dashboard");

// User menu
await page.click('button[aria-label="Account menu"]');
await page.waitForTimeout(400);
const logoutItem = await page.locator('text=Log out').count();
console.log("user menu has Log out:", logoutItem > 0);
await shot("rf-01-user-menu");
await page.keyboard.press("Escape");

// Notifications
await page.click('button[aria-label="Notifications"]');
await page.waitForTimeout(400);
const notif = await page.locator("text=You're all caught up.").count();
console.log("notifications empty state:", notif > 0);
await page.keyboard.press("Escape");

// CSV export
await page.click('a[href="/commissions"]');
await page.waitForTimeout(700);
const [ download ] = await Promise.all([
  page.waitForEvent("download"),
  page.click('button:has-text("Export CSV")'),
]);
const fname = download.suggestedFilename();
const path = `${DL}/${fname}`;
await download.saveAs(path);
console.log("CSV downloaded:", fname, "exists:", existsSync(path));

await browser.close();
console.log(errors.length ? "PAGE ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
