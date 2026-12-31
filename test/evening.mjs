// ערב שלם עם 6 שחקנים אמיתיים בדפדפן. BASE=https://... node test/evening.mjs
import { createRequire } from "node:module"; const { chromium, devices } = createRequire("/")("playwright");
import fs from "node:fs";
const BASE = process.env.BASE ?? "http://localhost:3000", OUT = "test/shots", D = "public/demo/";
let bad = 0; const ok = (c, m) => { console.log(c ? "  v" : "  X FAIL", m); if (!c) bad++; };
const T0 = Date.now(), lap = (m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1)}s] ${m}`);
const NAMES = ["נועה", "יואב", "דנה", "משה", "רונית", "איתן"];
// תמונה עם נתוני מיקום מזויפים
const gps = (f) => { const b = fs.readFileSync(D + f); const p = Buffer.from("Exif\0\0GPSSECRET-32.0853,34.7818"); const h = Buffer.from([0xff, 0xe1, 0, p.length + 2]); return { name: f, mimeType: "image/jpeg", buffer: Buffer.concat([b.subarray(0, 2), h, p, b.subarray(2)]) }; };
const heic = process.env.HEIC ? { name: "IMG_1.HEIC", mimeType: "image/heic", buffer: fs.readFileSync(process.env.HEIC) } : null;
const SETS = [["coffee", "sea", "tent"], ["mountain", "pizza", "stars"], ["plant", "cat", "window"], ["raccoon", "city", "cake"], ["rocket", "sea", "city"], ["stars", "tent", "coffee"]].map((s) => s.map((f) => gps(f + ".jpg")));
if (heic) SETS[1][0] = heic;
const br = await chromium.launch(); const errs = [];
const ctx = async (o) => { const c = await br.newContext({ locale: "he-IL", timezoneId: "Asia/Jerusalem", ...o }); const p = await c.newPage(); p.on("pageerror", (e) => errs.push(String(e))); p.on("dialog", (d) => d.accept()); return p; };
const tv = await ctx({ viewport: { width: 1920, height: 1080 } });
await tv.goto(BASE); await tv.waitForTimeout(400); await tv.click("text=פותחים שולחן"); await tv.waitForURL(/tv\/\d{4}/);
const code = tv.url().slice(-4), api = `${BASE}/api/t/${code}`; lap("שולחן " + code);
const H = JSON.parse(await tv.evaluate((c) => localStorage.getItem("lh:" + c), code)).h;
const get = async (h = {}) => (await fetch(api, { headers: h })).json();
const act = (d, h) => fetch(`${api}/act`, { method: "POST", headers: h, body: JSON.stringify(d) });
const ph = await Promise.all(NAMES.map(() => ctx({ ...devices["iPhone 13"], defaultBrowserType: undefined, viewport: { width: 390, height: 844 } })));
await Promise.all(ph.map(async (p, i) => { await p.goto(`${BASE}/t/${code}`); await p.fill(".namein", NAMES[i]); await p.click("text=לשולחן"); await p.waitForSelector(".faces"); await p.locator(".faces button:not([disabled])").nth(i).click(); await p.click("text=זה האייקון שלי"); await p.waitForSelector(".wordin"); }));
ok((await get({ "x-h": H })).players.length === 6, "6 הצטרפו בו זמנית, אף מקום לא נדרס");
ok((await get()).players.length === 0, "קוד בלבד לא מגלה כלום");
await Promise.all(ph.map(async (p, i) => { const w = p.locator(".wordin"); await w.nth(0).fill(["קפה", "גשם", "שקט", "כדורגל", "ים", "אופניים"][i]); await w.nth(1).fill("ועוד " + i); await w.nth(2).fill("<b>סוף</b>"); await p.click(".q-nav .btn"); }));
await ph[2].screenshot({ path: `${OUT}/p-photos-empty.png` });
await Promise.all(ph.map((p, i) => p.setInputFiles("[data-testid=files]", SETS[i]))); lap("18 תמונות יצאו");
await ph[1].waitForTimeout(500); await ph[1].reload(); // רענון באמצע העלאה
await ph[0].waitForSelector(".st.ok"); await ph[0].locator(".picks input").first().fill("הקפה של מרץ"); await ph[0].screenshot({ path: `${OUT}/p-photos.png`, fullPage: true });
await Promise.all(ph.map(async (p, i) => { if (i === 1) { await p.waitForSelector(".quiz"); if (await p.locator(".wordin").count()) await p.click(".q-nav .btn"); } else if (i === 3) return; }));
await Promise.all(ph.map(async (p) => { await p.click(".q-nav .btn"); await p.fill("textarea", "ללמוד לשחות כמו שצריך"); await p.click(".q-nav .btn"); await p.click("text=הכי אהוב השנה"); await p.fill(".songin", "שיר סודי <b>"); await p.click(".q-nav .btn"); await p.waitForSelector("text=עוד רגע: תודות"); }));
await ph[0].screenshot({ path: `${OUT}/p-wait.png` });
let v; for (let i = 0; i < 60; i++) { await tv.waitForTimeout(400); v = await get({ "x-h": H }); if (v.players.every((p) => !p.uploading)) break; await tv.waitForTimeout(500); }
await tv.waitForTimeout(900); const K = await Promise.all(ph.map(async (p) => ({ "x-p": JSON.parse(await p.evaluate((c) => localStorage.getItem("lh:" + c), code)).p })));
const owns = await Promise.all(K.map(get)); ok(owns.every((o) => o.own.photos?.length === 3 && o.own.photos.every((x) => x.ready)), "כל 18 התמונות עלו, כולל מי שעשה רענון באמצע: " + owns.map((o) => o.own.photos?.filter((x) => x.ready).length)); lap("העלאות נגמרו");
const raw = Buffer.from(await (await fetch(`${BASE}/api/img/${owns[0].own.photos[0].id}`)).arrayBuffer()); ok(raw.length > 5000 && !raw.includes("GPSSECRET") && !raw.includes("Exif"), "אין נתוני מיקום בתמונה");
ok(owns[0].own.photos[0].caption === "הקפה של מרץ", "כיתוב נשמר");
await tv.screenshot({ path: `${OUT}/tv-lobby.png` });
await tv.click("text=כולם כאן");
await Promise.all(ph.map(async (p, i) => { if (i === 5) return; await p.waitForSelector("textarea"); const t = p.locator("textarea"); ok(i || (await t.count()) === 5, "שאלת התודות נפתחה עם כל השמות"); await t.nth(0).fill(`הטרמפ ההוא בגשם, ועל זה שתמיד יש זמן לשמוע`); await t.nth(1).fill("הצחוק"); if (i === 0) await p.screenshot({ path: `${OUT}/p-thanks.png` }); await p.click(".q-nav .btn"); await p.fill("textarea", "לראות שלג, לפחות פעם אחת"); await p.click(".q-nav .btn"); await p.waitForSelector(".fin .status.good"); }));
// שתי שליחות באותו רגע, מאותו שחקן ומשני שחקנים
await Promise.all([act({ type: "answer", q: "ach", v: "א" }, K[3]), act({ type: "answer", q: "wish", v: "ב" }, K[3]), act({ type: "answer", q: "ach", v: "ג" }, K[4]), act({ type: "thanks", to: 0, v: "ד" }, K[3]), act({ type: "thanks", to: 0, v: "ה" }, K[4])]);
v = await Promise.all([get(K[3]), get(K[4])]); ok(v[0].own.ach === "א" && v[0].own.wish === "ב" && v[1].own.ach === "ג" && v[0].own.thanks[0] === "ד" && v[1].own.thanks[0] === "ה", "חמש שליחות באותו רגע, הכול נשמר");
await ph[0].waitForTimeout(1500); await ph[0].screenshot({ path: `${OUT}/p-done.png` });
await ph[5].context().close(); lap("איתן עזב באמצע"); const live = ph.slice(0, 5);
await tv.click("button:text-is(\"מתחילים\")"); await tv.waitForSelector(".s-who");
const me0 = await get(K[0]); ok(!JSON.stringify(me0).includes("ללמוד לשחות") && !me0.stage.name, "תשובות שלא נחשפו לא נשלחות לטלפון");
ok((await act({ type: "go", to: "next", run: 1, idx: 0 }, K[1])).status === 403, "רק המארח מקדם");
await Promise.all([1, 2].map(() => act({ type: "go", to: "next", run: 1, idx: 0 }, { "x-h": H }))); v = await get({ "x-h": H }); ok(v.idx === 1, "לחיצה כפולה מקדמת צעד אחד");
await act({ type: "go", to: "back", run: 1, idx: 1 }, { "x-h": H });
const seen = new Set(); let voteOk = true, shot = 0;
for (let n = 0; n < 160; n++) {
  v = await get({ "x-h": H }); const s = v.stage, open = s.open ?? (s.k === "thx" ? s.notes.length > 0 : s.go), key = `${s.k}${open ? "-open" : ""}`;
  if (s.k === "album") break;
  const votable = ["who", "poll", "photo", "song"].includes(s.k) && !s.open;
  if (votable && shot < 9) { await Promise.all(live.map(async (p, i) => { const b = p.locator(s.k === "poll" ? ".bars button" : ".options button"); await p.waitForFunction((x) => document.querySelector(".stage")?.className.includes("s-" + x) && !document.querySelector(".stage.open"), s.k).catch(() => {}); await p.waitForTimeout(150); if (await b.count()) await b.nth((i + n) % (await b.count())).click({ timeout: 3000 }).catch(() => { voteOk = false; }); })); shot++; }
  if (!seen.has(key)) { seen.add(key); await tv.waitForTimeout(s.k === "photo" ? 3600 : s.k === "thx" ? 3200 : 2600);
    if (votable) { const x = (await get(K[0])).stage; console.log("   ", key, `${x.voted}/${x.voters}`); if (shot < 9 && s.k !== "photo") ok(x.voted === 5 && x.voters >= 5, "כל המחוברים הצביעו, ומי שעזב לא תוקע"); }
    await Promise.all([tv.screenshot({ path: `${OUT}/tv-${key}.png` }), ph[0].screenshot({ path: `${OUT}/p-${key}.png` })]);
    if (s.k === "photo" && !s.open) { const ys = await Promise.all(K.slice(0, 5).map(get)); const mine = ys.findIndex((y) => y.stage.yours); if (mine >= 0) { ok((await act({ type: "vote", v: 0, run: v.run, idx: v.idx }, K[mine])).status === 400, "בעל התמונה לא יכול להצביע"); await ph[mine].screenshot({ path: `${OUT}/p-mine.png` }); }
      await live[4].reload(); await live[4].waitForSelector(".s-photo"); ok(true, "רענון באמצע משחק חוזר לאותו מקום"); await tv.waitForTimeout(3500); await tv.screenshot({ path: `${OUT}/tv-photo-8s.png` }); } }
  if (s.k === "photo" && s.open && !seen.has("ph2") && s.n === 3) { seen.add("ph2"); await tv.waitForTimeout(4200); await tv.screenshot({ path: `${OUT}/tv-photo-open2.png` }); }
  if (s.k === "count" && s.go) { await tv.waitForSelector(".newyear", { timeout: 15000 }); await tv.waitForTimeout(1800); await tv.screenshot({ path: `${OUT}/tv-newyear.png` }); await ph[0].screenshot({ path: `${OUT}/p-newyear.png` }); }
  await act({ type: "go", to: shot >= 9 && s.k !== "song" && s.k !== "thx" && s.k !== "photo" && s.k !== "count" ? "skip" : "next", run: v.run, idx: v.idx }, { "x-h": H }); await tv.waitForTimeout(80);
}
ok(voteOk, "כל ההצבעות נקלטו"); lap("הגענו לאלבום");
await tv.waitForSelector(".wall"); await tv.waitForTimeout(2500); await tv.screenshot({ path: `${OUT}/tv-album.png` });
const id = v.stage.id; ok(id.length >= 32, "קישור אלבום ארוך ואקראי");
await ph[0].goto(`${BASE}/album/${id}`); await ph[0].waitForSelector(".wall"); await ph[0].waitForTimeout(1500); await ph[0].screenshot({ path: `${OUT}/p-album.png` });
await tv.goto(`${BASE}/album/${id}`); await tv.waitForSelector(".wall"); await tv.waitForTimeout(800);
const [dl] = await Promise.all([tv.waitForEvent("download", { timeout: 20000 }), tv.click("text=להוריד כתמונה")]); await dl.saveAs(`${OUT}/poster.jpg`); ok(fs.statSync(`${OUT}/poster.jpg`).size > 50000, "האלבום יורד כתמונה");
const al = await (await fetch(`${BASE}/api/album/${id}`)).json(); ok(al.people.every((p) => p.song?.k === 1 && p.song.t === "שיר סודי <b>"), "השירים נשמרו באלבום"); ok(al.people.length === 6 && al.people.every((p) => p.photos.length === 3), "האלבום מלא, גם של מי שעזב"); ok(!(await tv.content()).includes("<b>סוף</b>"), "טקסט של שחקנים נשאר טקסט");
ok((await fetch(BASE)).headers.get("x-robots-tag")?.includes("noindex"), "noindex");
ok(!errs.length, "אין שגיאות בדפדפן " + errs.slice(0, 3)); await br.close(); lap(bad ? `${bad} נכשלו` : "הכול עבר"); process.exit(bad ? 1 : 0);
