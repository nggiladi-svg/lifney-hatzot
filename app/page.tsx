"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { local, post, setKeys } from "@/lib/client";
import { Polaroid } from "@/components/ui";

export default function Home() {
  const nav = useRouter();
  const [join, setJoin] = useState(false);
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState("");
  useEffect(() => { try { const l = JSON.parse(local.get("lh:last") ?? "null"); if (l && Date.now() - l.at < 864e5) setLast(l.code); } catch { /* */ } }, []);

  const open = async (demo = false) => {
    if (busy) return;
    setBusy(true); setErr("");
    try {
      const r = await post<{ code: string; host: string }>("/api/create", { demo });
      setKeys(r.code, { h: r.host });
      const big = matchMedia("(min-width: 900px)").matches;
      nav.push(big ? `/tv/${r.code}` : `/t/${r.code}`);
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  };

  return (
    <main className="home">
      <div className="hero" aria-hidden="true">
        <Polaroid src="/demo/sea.jpg" ar={4 / 3} n={0} develop="slow" caption="יולי" />
        <Polaroid src="/demo/coffee.jpg" ar={3 / 2} n={1} develop="slow" wait={0.9} caption="כל בוקר" />
        <Polaroid src="/demo/cat.jpg" ar={3 / 2} n={2} develop="slow" wait={1.8} caption="הבוס" />
      </div>
      <div className="home-text">
        <h1>לפני חצות</h1>
        <p className="lead">הפילם של 2026. כל אחד מביא כמה רגעים מהטלפון, והשולחן מנחש של מי הם.</p>
        {!join ? <>
          <button className="btn big" disabled={busy} onClick={() => open()}>{busy ? "פותחים…" : "פותחים שולחן"}</button>
          <button className="btn big line" onClick={() => setJoin(true)}>מצטרפים עם קוד</button>
        </> : (
          <form onSubmit={(e) => { e.preventDefault(); if (code.length === 4) nav.push(`/t/${code}`); else setErr("הקוד הוא 4 ספרות"); }}>
            <input className="codein" dir="ltr" inputMode="numeric" pattern="[0-9]*" autoComplete="off" autoFocus maxLength={4} aria-label="קוד בן 4 ספרות" placeholder="0000" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))} />
            <button className="btn big">מצטרפים</button>
            <button type="button" className="link" onClick={() => setJoin(false)}>חזרה</button>
          </form>
        )}
        {err && <p className="err" role="alert">{err}</p>}
        <nav className="small-links">
          {last && <a href={`/t/${last}`}>לחזור לשולחן {last}</a>}
          <a href="/tv">לחבר טלוויזיה</a>
          <button className="link" onClick={() => open(true)}>חזרה גנרלית</button>
        </nav>
      </div>
    </main>
  );
}
