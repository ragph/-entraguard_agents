import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const OUT = "D:/Workspace/AGENT/scripts/shots";
mkdirSync(OUT, { recursive: true });

const BASE = "http://localhost:5173";

async function login(page, email) {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.fill("#email", email);
  await page.fill("#password", "password123");
  await page.click('button[type="submit"]');
  await page.waitForURL("**/dashboard", { timeout: 10000 });
  // wait for mock latency + data render
  await page.waitForTimeout(900);
}

async function shot(page, name) {
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  console.log(`captured ${name}`);
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();

page.on("console", (m) => { if (m.type() === "error") console.log("PAGE ERROR:", m.text()); });
page.on("pageerror", (e) => console.log("UNCAUGHT:", e.message));

// --- Admin journey ---
await login(page, "admin@acp.dev");
await shot(page, "01-admin-dashboard");

await page.click('a[href="/commissions"]');
await page.waitForTimeout(900);
await shot(page, "02-admin-commissions");

await page.click('a[href="/payouts"]');
await page.waitForTimeout(900);
await shot(page, "03-admin-payouts");

await page.click('a[href="/agents"]');
await page.waitForTimeout(900);
await shot(page, "04-admin-agents");

// --- Agent journey ---
await page.click('button[aria-label="Log out"]');
await page.waitForURL("**/login", { timeout: 10000 });
await login(page, "ana@acp.dev");
await shot(page, "05-agent-dashboard");

await page.click('a[href="/payouts"]');
await page.waitForTimeout(900);
await shot(page, "06-agent-payouts");

// Mobile view of dashboard
await page.click('a[href="/dashboard"]');
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(600);
await shot(page, "07-agent-dashboard-mobile");

await browser.close();
console.log("DONE");
