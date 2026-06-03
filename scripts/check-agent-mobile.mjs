import { chromium, devices } from "playwright";
const OUT = "D:/Workspace/AGENT/scripts/shots/mobile";
const BASE = "http://localhost:5173";
const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices["iPhone 13"] });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push("UNCAUGHT: " + e.message));
const shot = async (n) => { await page.screenshot({ path: `${OUT}/${n}.png` }); console.log("captured", n); };

// Log in as agent Ana
await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.click('button:has-text("Agent · Ana")');
await page.waitForURL("**/dashboard");
await page.waitForTimeout(900);

// Commissions -> tap a card -> bottom sheet
await page.goto(`${BASE}/commissions`, { waitUntil: "networkidle" });
await page.waitForTimeout(800);
await page.locator('.md\\:hidden [role="button"]').first().click();
await page.waitForTimeout(700);
const sheetOpen = await page.locator('text=Transaction Details').count();
console.log("commission bottom sheet open:", sheetOpen > 0);
await shot("m-agent-commission-sheet");
await page.keyboard.press("Escape");
await page.waitForTimeout(400);

// Payouts -> form + history
await page.goto(`${BASE}/payouts`, { waitUntil: "networkidle" });
await page.waitForTimeout(800);
await shot("m-agent-payouts");

await browser.close();
console.log(errors.length ? "PAGE ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
