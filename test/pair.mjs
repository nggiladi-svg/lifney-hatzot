// אישור טלוויזיה, מצטרף מאוחר, ושעון חצות (אזור זמן שבו עכשיו 23:xx)
import { createRequire } from "node:module"; const { chromium } = createRequire("/")("playwright");
const B = process.env.BASE ?? "http://localhost:3000"; let bad = 0; const ok = (c, m) => { console.log(c ? "v" : "X FAIL", m); if (!c) bad++; };
const off = 23 - new Date().getUTCHours(), tz = off > 14 ? `Etc/GMT+${24 - off}` : `Etc/GMT-${off}`;
const br = await chromium.launch(); const mk = async (w, h) => { const p = await (await br.newContext({ viewport: { width: w, height: h }, timezoneId: tz })).newPage(); p.on("dialog", (d) => d.accept()); return p; };
const [h, tv, late] = await Promise.all([mk(390, 844), mk(1920, 1080), mk(390, 844)]);
await h.goto(B); await h.waitForTimeout(500); await h.click("text=חזרה גנרלית"); await h.waitForURL(/\/t\/\d{4}/); const c = h.url().slice(-4);
await h.fill(".namein", "נועה"); await h.click("text=לשולחן"); await h.waitForSelector(".panel");
await tv.goto(B + "/tv"); await tv.fill(".codein", c); await tv.click("text=לחבר"); await tv.waitForSelector("text=עוד לחיצה אחת"); ok(!(await tv.content()).includes("תמר"), "טלוויזיה לא מאושרת לא רואה כלום");
await h.click("text=לאשר"); await tv.waitForSelector(".seat"); ok(true, "אחרי אישור היא מחוברת");
await h.click("button:text-is(\"מתחילים\")"); await h.waitForSelector(".s-who");
await late.goto(`${B}/t/${c}`); await late.fill(".namein", "יעל"); await late.click("text=לשולחן"); await late.waitForSelector("text=עוד רגע בפנים"); await h.click(".pending >> text=לאשר"); await late.waitForSelector(".stage"); ok(true, "מצטרפת מאוחרת נכנסת באישור");
const key = JSON.parse(await h.evaluate((c) => localStorage.getItem("lh:" + c), c)).h, H = { "x-h": key };
for (let i = 0; i < 30; i++) { const v = await (await fetch(`${B}/api/t/${c}`, { headers: H })).json(); if (v.stage.k === "count") break; await fetch(`${B}/api/t/${c}/act`, { method: "POST", headers: H, body: JSON.stringify({ type: "go", to: v.stage.k === "cheers" ? "next" : "round", run: v.run, idx: v.idx }) }); }
await tv.waitForSelector(".clock b"); await tv.waitForTimeout(500); ok(/^\d\d:\d\d$/.test(await tv.locator(".clock b").innerText()), "שעון חי לפני חצות: " + await tv.locator(".clock b").innerText()); await tv.screenshot({ path: "test/shots/tv-clock.png" });
await br.close(); process.exit(bad);
