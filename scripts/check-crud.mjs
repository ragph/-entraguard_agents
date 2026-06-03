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

// --- Record Payment ---
await page.click('a[href="/commissions"]');
await page.waitForTimeout(700);
const before = await page.locator("tbody tr").count();
await page.click('button:has-text("Record Payment")');
await page.waitForTimeout(300);
await page.fill("#amount", "8000");
await page.click('button:has-text("Record Payment") >> nth=1'); // submit in dialog
await page.waitForTimeout(900);
const after = await page.locator("tbody tr").count();
console.log(`commission rows: ${before} -> ${after} (expect +1)`);
await shot("crud-01-after-record-payment");

// --- Customer delete guard (Dela Cruz Mart has payments => should be blocked) ---
await page.click('a[href="/customers"]');
await page.waitForTimeout(700);
await page.locator('tr:has-text("Dela Cruz Mart") button[aria-label="Delete customer"]').click();
await page.waitForTimeout(300);
await page.click('button:has-text("Delete customer")');
await page.waitForTimeout(800);
const guardToast = await page.locator('text=has payments').count();
console.log("delete-guard toast shown:", guardToast > 0);
await shot("crud-02-customer-delete-guard");

await browser.close();
console.log(errors.length ? "PAGE ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
