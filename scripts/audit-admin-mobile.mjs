import { chromium, devices } from "playwright";
const OUT = "D:/Workspace/AGENT/scripts/shots/mobile";
const BASE = "http://localhost:5173";
const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices["iPhone 13"] });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push("UNCAUGHT: " + e.message));
async function ov(label){const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:window.innerWidth}));console.log(`${m.sw>m.iw+1?"⚠ OVERFLOW":"ok"}  ${label} (${m.sw}/${m.iw})`);}

await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.click('button:has-text("Admin")');
await page.waitForURL("**/dashboard");

await page.goto(`${BASE}/agents`, { waitUntil: "networkidle" }); await page.waitForTimeout(700);
await ov("agents"); await page.screenshot({ path: `${OUT}/adm-agents.png` });

await page.goto(`${BASE}/schools`, { waitUntil: "networkidle" }); await page.waitForTimeout(700);
await ov("schools"); await page.screenshot({ path: `${OUT}/adm-schools.png` });

await page.goto(`${BASE}/commissions`, { waitUntil: "networkidle" }); await page.waitForTimeout(700);
await ov("commissions");

// agent detail
await page.goto(`${BASE}/agents`, { waitUntil: "networkidle" }); await page.waitForTimeout(500);
await page.locator('.md\:hidden [role="button"]').first().click();
await page.waitForURL("**/agents/**"); await page.waitForTimeout(700);
await ov("agent-detail"); await page.screenshot({ path: `${OUT}/adm-agent-detail.png`, fullPage: true });

await browser.close();
console.log(errors.length ? "PAGE ERRORS:\n" + errors.join("\n") : "NO PAGE ERRORS");
