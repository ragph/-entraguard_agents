import { chromium } from "playwright";
const BASE = "http://localhost:5173";
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:1440,height:900} })).newPage();
await page.goto(`${BASE}/login`,{waitUntil:"networkidle"});
await page.click('button:has-text("Agent · Ana")'); await page.waitForURL("**/dashboard");
await page.goto(`${BASE}/commissions`,{waitUntil:"networkidle"}); await page.waitForTimeout(800);
await page.fill('input[placeholder="Search by school or parent…"]', "zzzzz");
await page.waitForTimeout(1300); // debounce + mock latency
const noMatch = await page.locator('text=No matches').count();
console.log("filtered 'No matches' (Ana):", noMatch>0);
await browser.close();
