// חזרה גנרלית: שחקנים מדומים, מחשב וטלפון
import { createRequire } from "node:module"; const { chromium } = createRequire("/")("playwright");
const BASE = process.env.BASE ?? "http://localhost:3000", O = "test/shots"; const br = await chromium.launch(); const errs = [];
const mk = async (w, h) => { const c = await br.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500 }); const p = await c.newPage(); p.on("pageerror", (e) => errs.push(String(e))); await p.goto(BASE); await p.waitForTimeout(900); return p; };
const [tv, ph] = await Promise.all([mk(1920, 1080), mk(390, 844)]);
const heroShot = Promise.all([tv, ph].map(async (p, i) => { await p.waitForTimeout(8500); await p.screenshot({ path: `${O}/home-${i ? "p" : "tv"}.png` }); await p.click("text=חזרה גנרלית"); })); await heroShot;
await tv.waitForSelector(".seat.done"); await tv.waitForTimeout(1800); await tv.screenshot({ path: `${O}/d-lobby.png` });
await tv.click("text=לשלוט מהטלפון"); await tv.waitForTimeout(300); await tv.screenshot({ path: `${O}/d-remote.png` }); await tv.click("text=סגירה");
await ph.fill(".namein", "נועה"); await ph.click("text=לשולחן"); await ph.waitForSelector(".panel"); await ph.waitForTimeout(700); await ph.screenshot({ path: `${O}/d-host.png` });
await Promise.all([tv.click("button:text-is(\"מתחילים\")"), ph.click("button:text-is(\"מתחילים\")")]); await Promise.all([tv, ph].map((p) => p.waitForSelector(".s-who")));
let got = {}, album = false;
const drive = async (p, tag) => { for (let i = 0; i < 200; i++) { const c = await p.locator(".stage").getAttribute("class"); const m = await p.locator(".stage .moment").count(); const k = m ? "moment" : c.includes("s-photo open") || (c.includes("s-photo") && c.includes("open")) ? "photo" : c.includes("s-thx") && await p.locator("blockquote").count() ? "thx" : c.includes("s-wish") ? "wish" : c.includes("s-poll") && !c.includes("open") ? "poll" : "";
  if (k && !got[tag + k]) { got[tag + k] = 1; await p.waitForTimeout(k === "poll" ? 6500 : k === "moment" ? 1000 : 4000); await p.screenshot({ path: `${O}/d-${tag}-${k}.png` }); }
  if (c.includes("s-album")) { album = true; return; }
  if (tag === "tv") { const r = await p.evaluate(() => { const e = document.querySelector(".stage"), b = e.getBoundingClientRect(); return b.height >= innerHeight - 1 && b.top <= 1 && (e.className.includes("album") || [...e.children].every((x) => x.getBoundingClientRect().bottom <= innerHeight + 2)); }); if (!r) errs.push("מסך לא מלא: " + c); }
  const before = await p.locator(".stage").innerHTML(); await p.click(".hb .btn"); await p.waitForFunction((b) => document.querySelector(".stage").innerHTML !== b, before, { timeout: 5000 }).catch(() => {}); } };
await Promise.all([drive(tv, "tv"), drive(ph, "p")]);
console.log("album", album, Object.keys(got).join(" "), "errors", errs); await br.close(); process.exit(album && !errs.length ? 0 : 1);
