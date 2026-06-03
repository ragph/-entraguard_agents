import { chromium, devices } from "playwright";
import { mkdirSync } from "node:fs";
const OUT = "D:/Workspace/AGENT/scripts/shots/mobile";
mkdirSync(OUT, { recursive: true });
const BASE = "http://localhost:5173";

const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices["iPhone 13"] }); // 390x844, touch
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push("UNCAUGHT: " + e.message));

async function overflow(label) {
  const m = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    iw: window.innerWidth,
  }));
  const overflowing = m.sw > m.iw + 1;
  console.log(`${overflowing ? "⚠ OVERFLOW" : "ok"}  ${label}  (scrollW=${m.sw}, innerW=${m.iw})`);
}
const shot = async (n) => { await page.screenshot({ path: `${OUT}/${n}.png`, fullPage: true }); };

await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.waitForTimeout(800);
await overflow("login"); await shot("m-login");

await page.click('button:has-text("Admin")');
await page.waitForURL("**/dashboard");
await page.waitForTimeout(900);
await overflow("dashboard"); await shot("m-dashboard");

// open sidebar drawer
await page.click('button[aria-label="Open menu"]');
await page.waitForTimeout(400);
await shot("m-sidebar"); await overflow("sidebar-open");
await page.keyboard.press("Escape");
await page.click('body', { position: { x: 360, y: 400 } }).catch(() => {});
await page.waitForTimeout(300);

for (const [path, name] of [
  ["/commissions", "commissions"],
  ["/schools", "schools"],
  ["/agents", "agents"],
  ["/payouts", "payouts"],
]) {
  // navigate via command menu to be safe (sidebar closed)
  await page.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await overflow(name); await shot(`m-${name}`);
}

// agent detail
await page.goto(`${BASE}/agents`, { waitUntil: "networkidle" });
await page.waitForTimeout(600);
await page.locator("tbody tr").first().click();
await page.waitForURL("**/agents/**");
await page.waitForTimeout(700);
await overflow("agent-detail"); await shot("m-agent-detail");

// school detail
await page.goto(`${BASE}/schools`, { waitUntil: "networkidle" });
await page.waitForTimeout(600);
await page.locator("tbody tr").first().click();
await page.waitForURL("**/schools/**");
await page.waitForTimeout(700);
await overflow("school-detail"); await shot("m-school-detail");

// a dialog (record subscription)
await page.goto(`${BASE}/commissions`, { waitUntil: "networkidle" });
await page.waitForTimeout(600);
await page.click('button:has-text("Record Subscription")');
await page.waitForTimeout(400);
await overflow("dialog-open"); await shot("m-dialog");

await browser.close();
console.log(errors.length ? "PAGE ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
