import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const OUT = "D:/Workspace/AGENT/scripts/shots";
mkdirSync(OUT, { recursive: true });
const BASE = "http://localhost:5173";

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push("UNCAUGHT: " + e.message));

async function login(email, pw = "password123") {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.fill("#email", email);
  await page.fill("#password", pw);
  await page.click('button[type="submit"]');
  await page.waitForTimeout(900);
}
const shot = async (n) => { await page.screenshot({ path: `${OUT}/${n}.png`, fullPage: true }); console.log("captured", n); };

// --- Admin: Agent Management list ---
await login("admin@acp.dev");
await page.waitForURL("**/dashboard");
await page.click('a[href="/agents"]');
await page.waitForTimeout(700);
await shot("v2-01-agent-management");

// Onboard a new agent
await page.click('button:has-text("Onboard Agent")');
await page.waitForTimeout(300);
await page.fill("#name", "Carlos Tan");
await page.fill("#email", "carlos@acp.dev");
await page.fill("#rate", "15");
await page.click('button:has-text("Create Agent")');
await page.waitForTimeout(900);
await shot("v2-02-onboard-result"); // shows temp password
await page.click('button:has-text("Done")');
await page.waitForTimeout(500);

// Manage an agent (Ben — has PENDING KYC) -> detail page
await page.click('tr:has-text("Ben Cruz") a:has-text("Manage")');
await page.waitForTimeout(800);
await shot("v2-03-agent-detail");

// Verify Ben's pending KYC doc
await page.click('button:has-text("Verify")');
await page.waitForTimeout(800);
await shot("v2-04-after-kyc-verify");

// Suspend Ben
await page.click('button:has-text("Suspend")');
await page.waitForTimeout(800);
await shot("v2-05-after-suspend");

// --- Admin: Customers ---
await page.click('a[href="/customers"]');
await page.waitForTimeout(700);
await shot("v2-06-customers");

// --- Suspended agent cannot log in ---
await page.click('button[aria-label="Log out"]');
await page.waitForURL("**/login");
await page.fill("#email", "ben@acp.dev");
await page.fill("#password", "password123");
await page.click('button[type="submit"]');
await page.waitForTimeout(900);
await shot("v2-07-suspended-login-blocked"); // should show error, still on login

// --- Agent self-service profile ---
await login("ana@acp.dev");
await page.waitForURL("**/dashboard");
await page.click('a[href="/profile"]');
await page.waitForTimeout(800);
await shot("v2-08-agent-profile");

await browser.close();
console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
console.log("DONE");
