// מתרגם את הפרוטוקול של Upstash ל-Redis מקומי. לבדיקות בלבד.
import http from "node:http"; import net from "node:net";
const enc = (a) => `*${a.length}\r\n` + a.map((x) => { const s = String(x); return `$${Buffer.byteLength(s)}\r\n${s}\r\n`; }).join("");
const sock = net.connect(6399); let buf = Buffer.alloc(0); const q = [];
function parse(i) { const e = buf.indexOf("\r\n", i); if (e < 0) return; const t = String.fromCharCode(buf[i]), l = buf.toString("utf8", i + 1, e); let n = e + 2;
  if (t === "+") return [l, n]; if (t === ":") return [Number(l), n]; if (t === "-") return [{ error: l }, n];
  if (t === "$") { const k = +l; if (k < 0) return [null, n]; if (buf.length < n + k + 2) return; return [buf.toString("utf8", n, n + k), n + k + 2]; }
  if (t === "*") { const o = []; for (let j = 0; j < +l; j++) { const r = parse(n); if (!r) return; o.push(r[0]); n = r[1]; } return [o, n]; } }
sock.on("data", (d) => { buf = Buffer.concat([buf, d]); for (let r; buf.length && (r = parse(0)); ) { buf = buf.subarray(r[1]); q.shift()(r[0]); } });
const cmd = (a) => new Promise((r) => { q.push(r); sock.write(enc(a)); });
let n = 0;
http.createServer(async (req, res) => { let b = ""; for await (const c of req) b += c; if (req.url === "/n") return res.end(String(n)); const j = JSON.parse(b); let out;
  const wrap = (r) => (r?.error ? r : { result: r }); n += Array.isArray(j[0]) ? j.length : 1;
  if (req.url.includes("multi-exec")) { const ps = [cmd(["MULTI"]), ...j.map(cmd), cmd(["EXEC"])]; out = (await Promise.all(ps)).at(-1).map(wrap); }
  else if (req.url.includes("pipeline")) out = (await Promise.all(j.map(cmd))).map(wrap); else out = wrap(await cmd(j));
  res.setHeader("content-type", "application/json"); res.end(JSON.stringify(out)); }).listen(8079);
