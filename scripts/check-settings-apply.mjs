import { chromium } from "playwright";
const BASE = "http://localhost:5173";
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:1440,height:900} })).newPage();
await page.goto(`${BASE}/login`,{waitUntil:"networkidle"});
await page.click('button:has-text("Admin")'); await page.waitForURL("**/dashboard");
// SPA-navigate to settings (no reload), change share to 45, save
await page.click('a[href="/settings"]'); await page.waitForTimeout(700);
await page.fill('#share', '45');
await page.click('button:has-text("Save Settings")');
await page.waitForTimeout(800);
// SPA-navigate to commissions, open record dialog
await page.click('a[href="/commissions"]'); await page.waitForTimeout(700);
await page.click('button:has-text("Record Subscription")'); await page.waitForTimeout(700);
const has45 = await page.locator('text=flat ₱45.00').count();
console.log("dialog reflects configured ₱45 share (SPA nav, store persists):", has45>0);
await browser.close();
