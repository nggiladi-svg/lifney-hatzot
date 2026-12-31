// שליחות באותו רגע, ישירות מול השרת, בלי דפדפן באמצע
const B = process.env.BASE ?? "http://localhost:3000"; const j = (r) => r.json();
const { code, host } = await fetch(B + "/api/create", { method: "POST", body: "{}" }).then(j); const U = `${B}/api/t/${code}`, H = { "x-h": host };
const P = await Promise.all([1, 2, 3, 4, 5, 6].map((i) => fetch(U + "/join", { method: "POST", body: JSON.stringify({ name: "ש" + i }) }).then(j).then((r) => ({ "x-p": r.token }))));
const act = (h, d) => fetch(U + "/act", { method: "POST", headers: h, body: JSON.stringify(d) }).then((r) => r.status);
await act(H, { type: "lock" }); const S = await Promise.all(P.map((h) => fetch(U, { headers: h }).then(j).then((v) => v.you.s)));
let sent = 0, lost = 0, stale = 0, http = 0;
for (let n = 0; n < 15; n++) {
  const st = await Promise.all(P.flatMap((h, i) => [act(h, { type: "answer", q: "ach", v: `a${n}-${i}` }), act(h, { type: "answer", q: "wish", v: `w${n}-${i}` }), act(h, { type: "answer", q: "words", v: [`q${n}-${i}`] }), act(h, { type: "thanks", to: S[(i + 1) % 6], v: `t${n}-${i}` })]));
  sent += st.length; http += st.filter((x) => x !== 200).length;
  const check = async () => { const vs = await Promise.all(P.map((h) => fetch(U, { headers: h }).then(j))); return vs.reduce((a, v, i) => a + [v.own.ach === `a${n}-${i}`, v.own.wish === `w${n}-${i}`, v.own.words?.[0] === `q${n}-${i}`, v.own.thanks[S[(i + 1) % 6]] === `t${n}-${i}`].filter((x) => !x).length, 0); };
  const a = await check(); if (a) { stale += a; await new Promise((r) => setTimeout(r, 2000)); lost += await check(); }
}
console.log({ sent, http_errors: http, not_yet_visible: stale, lost }); process.exit(lost || http ? 1 : 0);
