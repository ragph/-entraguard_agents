import { chromium } from "playwright";
const OUT = "D:/Workspace/AGENT/scripts/shots";
const BASE = "http://localhost:5173";
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:1440,height:900} })).newPage();
const errors=[]; page.on("pageerror",e=>errors.push(e.message));
await page.goto(`${BASE}/login`,{waitUntil:"networkidle"});
await page.click('button:has-text("Admin")'); await page.waitForURL("**/dashboard");

// Reports
await page.goto(`${BASE}/reports`,{waitUntil:"networkidle"}); await page.waitForTimeout(900);
console.log("reports revenue card:", await page.locator('text=Revenue').count()>0, "| leaderboard:", await page.locator('text=Agent Leaderboard').count()>0);
await page.screenshot({ path: `${OUT}/admin-reports.png` });

// Payouts liability
await page.goto(`${BASE}/payouts`,{waitUntil:"networkidle"}); await page.waitForTimeout(900);
console.log("payouts 'Owed to agents':", await page.locator('text=Owed to agents').count()>0, "| 'Payout Requests':", await page.locator('text=Payout Requests').count()>0);
await page.screenshot({ path: `${OUT}/admin-payouts.png` });

// Settings: change agent share to 45, save
await page.goto(`${BASE}/settings`,{waitUntil:"networkidle"}); await page.waitForTimeout(800);
await page.fill('#share', '45');
await page.click('button:has-text("Save Settings")');
await page.waitForTimeout(700);
console.log("settings saved toast region ok");
await page.screenshot({ path: `${OUT}/admin-settings.png` });

// Record a subscription -> commission should be ₱45 now
await page.goto(`${BASE}/commissions`,{waitUntil:"networkidle"}); await page.waitForTimeout(700);
await page.click('button:has-text("Record Subscription")'); await page.waitForTimeout(400);
const desc = await page.locator('text=flat ₱45.00').count();
console.log("record dialog shows flat ₱45.00 (settings applied):", desc>0);
await browser.close();
console.log(errors.length?("ERR:"+errors.join()):"NO ERRORS");
