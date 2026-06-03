import { chromium } from "playwright";
const BASE = "http://localhost:5173";
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:1440,height:900} })).newPage();
await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.click('button:has-text("Admin")'); await page.waitForURL("**/dashboard");
await page.waitForTimeout(1200);
const res = await page.evaluate(async () => {
  const el = document.querySelector(".num");
  const ff = el ? getComputedStyle(el).fontFamily : "(no .num element)";
  const sample = el ? el.textContent : "";
  // is Geist Mono actually loaded?
  const loaded = document.fonts.check('12px "Geist Mono"');
  const families = new Set();
  document.fonts.forEach(f => families.add(f.family));
  return { ff, sample, geistMonoLoaded: loaded, loadedFamilies: [...families] };
});
console.log(".num computed font-family:", res.ff);
console.log(".num sample text:", JSON.stringify(res.sample));
console.log("Geist Mono loaded:", res.geistMonoLoaded);
console.log("loaded font families:", res.loadedFamilies.join(", "));
await browser.close();
