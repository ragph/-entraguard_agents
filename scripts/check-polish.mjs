import { chromium } from "playwright";
const OUT = "D:/Workspace/AGENT/scripts/shots";
const BASE = "http://localhost:5173";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push("UNCAUGHT: " + e.message));
const shot = async (n) => { await page.screenshot({ path: `${OUT}/${n}.png` }); console.log("captured", n); };

await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.click('button:has-text("Admin")');
await page.waitForURL("**/dashboard");
await page.waitForTimeout(600);
console.log("title on dashboard:", await page.title());

// Open palette with Cmd/Ctrl+K
await page.keyboard.press("Control+k");
await page.waitForTimeout(400);
const inputVisible = await page.locator('[cmdk-input]').count();
console.log("palette input visible after Ctrl+K:", inputVisible > 0);
await shot("pl-01-command-palette");

// type and navigate
await page.locator('[cmdk-input]').fill("custom");
await page.waitForTimeout(300);
await page.keyboard.press("Enter");
await page.waitForURL("**/customers", { timeout: 5000 });
await page.waitForTimeout(600);
console.log("navigated via palette ->", page.url());
console.log("title on customers:", await page.title());
await shot("pl-02-customers-with-count");

// open via topbar search button
await page.click('button[aria-label="Open command menu"]');
await page.waitForTimeout(400);
const reopened = await page.locator('[cmdk-input]').count();
console.log("palette reopened via search button:", reopened > 0);

await browser.close();
console.log(errors.length ? "PAGE ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
