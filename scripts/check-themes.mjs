import { chromium } from "playwright";
const OUT = "D:/Workspace/AGENT/scripts/shots";
const BASE = "http://localhost:5173";

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push("UNCAUGHT: " + e.message));

async function setTheme(t) {
  await page.evaluate((theme) => localStorage.setItem("acp.theme", theme), t);
}
const shot = async (n) => { await page.screenshot({ path: `${OUT}/${n}.png`, fullPage: true }); console.log("captured", n); };

// Prime origin so localStorage is writable, set theme, then drive.
await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });

for (const theme of ["vercel", "wealth"]) {
  await setTheme(theme);
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200); // fonts
  await shot(`th-${theme}-01-login`);

  await page.click('button:has-text("Admin")');
  await page.waitForURL("**/dashboard", { timeout: 8000 });
  await page.waitForTimeout(1200);
  await shot(`th-${theme}-02-dashboard`);

  await page.click('a[href="/commissions"]');
  await page.waitForTimeout(900);
  await shot(`th-${theme}-03-commissions`);

  // log out to reset for next theme pass
  await page.click('button[aria-label="Log out"]');
  await page.waitForURL("**/login", { timeout: 8000 });
}

await browser.close();
console.log(errors.length ? "PAGE ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
console.log("DONE");
