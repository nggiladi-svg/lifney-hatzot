"use client";
import { use, useEffect, useRef, useState } from "react";
import { getKeys, post, setKeys, useAwake, useSound, useTable } from "@/lib/client";
import { HostBar, hostLink, Pending, useHost } from "@/components/Host";
import { Stage } from "@/components/Stage";
import { Buddy, Icon, Qr } from "@/components/ui";
import { quip } from "@/lib/funny";
import type { View } from "@/lib/types";

export default function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const [ok, setOk] = useState(false);
  useEffect(() => setOk(true), []);
  return ok ? <Tv code={code} /> : null;
}

function Tv({ code }: { code: string }) {
  const t = useTable(code);
  const h = useHost(t);
  const sound = useSound(true);
  const { view, error } = t;
  const [idle, setIdle] = useState(false);
  const asked = useRef(false);
  useAwake();

  useEffect(() => {
    if (!view || view.host || view.screen || asked.current) return;
    asked.current = true;
    post<{ token: string }>(`/api/t/${code}/screen`, {}, code).then((r) => { setKeys(code, { s: r.token }); t.refresh(); }).catch(() => { setTimeout(() => { asked.current = false; }, 5000); });
  }, [view, code, t]);

  useEffect(() => {
    let i: ReturnType<typeof setTimeout>;
    const wake = () => { setIdle(false); clearTimeout(i); i = setTimeout(() => setIdle(true), 4000); };
    wake();
    addEventListener("mousemove", wake); addEventListener("pointerdown", wake); addEventListener("keydown", wake);
    return () => { clearTimeout(i); removeEventListener("mousemove", wake); removeEventListener("pointerdown", wake); removeEventListener("keydown", wake); };
  }, []);

  const go = h.go, play = view?.phase === "play", host = view?.host;
  useEffect(() => {
    if (!play || !host) return;
    const k = (e: KeyboardEvent) => {
      if (e.repeat || (e.target as HTMLElement).tagName === "BUTTON" && (e.key === " " || e.key === "Enter")) return;
      if ([" ", "Enter", "ArrowLeft", "PageDown"].includes(e.key)) { e.preventDefault(); go("next"); }
      if (["ArrowRight", "PageUp"].includes(e.key)) { e.preventDefault(); go("back"); }
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  });

  if (error && !view) return <main className="tvroot tvmsg"><h1>{error.message}</h1><a className="btn" href="/tv">קוד אחר</a></main>;
  if (!view) return <main className="tvroot tvmsg"><h1>רגע…</h1></main>;
  if (!view.host && view.screen !== "ok") return <main className="tvroot tvmsg"><h1>עוד לחיצה אחת</h1><p>לאשר את המסך הזה בטלפון של מי שפתח את השולחן</p><b className="code" dir="ltr">{code}</b></main>;

  return (
    <main className={`tvroot ${idle && play ? "idle" : ""}`}>
      <div className="corner">
        {t.offline && <span className="tvnet">מתחברים מחדש…</span>}
        <button className="icon" aria-label={sound.on ? "להשתיק" : "להפעיל צליל"} onClick={(e) => { sound.toggle(); e.currentTarget.blur(); }}><Icon n={sound.on ? "sound" : "mute"} /></button>
        <button className="icon" aria-label="מסך מלא" onClick={(e) => { e.currentTarget.blur(); if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.(); }}><Icon n="full" /></button>
      </div>
      {play && view.stage ? <Stage view={view} stage={view.stage} tv now={t.now} shutter={sound.shutter} /> : <Lobby view={view} h={h} />}
      {play && view.host && <HostBar view={view} h={h} />}
    </main>
  );
}

function Lobby({ view, h }: { view: View; h: ReturnType<typeof useHost> }) {
  const [remote, setRemote] = useState(false);
  const [q, setQ] = useState(0);
  useEffect(() => { const i = setInterval(() => setQ((x) => x + 1), 9000); return () => clearInterval(i); }, []);
  const url = `${location.origin}/t/${view.code}`;
  const n = view.players.length, done = view.players.filter((p) => p.done).length;
  return (
    <div className="stage tv lobby">
      <div className="lb-join">
        <h1>לפני חצות</h1>
        <Qr url={url} label={`הצטרפות לשולחן ${view.code}`} />
        <p>סורקים, או נכנסים אל <b dir="ltr">{location.host}</b></p>
        <b className="code" dir="ltr">{view.code}</b>
      </div>
      <div className="lb-people">
        <h2>{n === 0 ? "מי ראשון?" : !view.locked ? "מי כאן?" : done === n ? "כולם מוכנים" : `סיימו ${done} מתוך ${n}`}</h2>
        <ul className={n > 6 ? "many" : ""}>{view.players.map((p) => (
          <li key={p.s} className={`seat ${p.done ? "done" : ""} ${p.on ? "" : "off"}`}><Buddy s={p.s} face={p.face} name={p.name} dark={!p.done} cls={p.done ? "show" : ""} />
            {view.host && <button className="icon" aria-label={`להוציא את ${p.name}`} onClick={() => { if (confirm(`להוציא את ${p.name} מהשולחן? התשובות יימחקו.`)) h.run({ type: "kick", s: p.s }); }}><Icon n="x" /></button>}</li>
        ))}</ul>
        {n > 0 && <p className="lb-hint">{view.locked ? "שאלת התודות פתוחה בטלפונים" : "אפשר כבר להתחיל את השאלון בטלפון"}</p>}
        {n > 1 && <p className="quip" key={q}>{quip("lobby", q)}</p>}
        {view.host && <div className="lb-ctl">
          <Pending view={view} h={h} />
          {h.err && <p className="err">{h.err}</p>}
          {!view.locked ? <button className="btn" disabled={n < 2} onClick={() => h.run({ type: "lock" })}>כולם כאן</button> : <button className="btn" disabled={n < 2} onClick={() => h.run({ type: "start" })}>מתחילים</button>}
          <button className="ghost" onClick={() => setRemote(true)}>לשלוט מהטלפון</button>
        </div>}
      </div>
      {remote && getKeys(view.code).h && <div className="modal" onClick={() => setRemote(false)}><div role="dialog" aria-label="שליטה מהטלפון"><h2>לשלוט מהטלפון</h2><Qr url={hostLink(view.code)} label="קוד לשליטה מהטלפון" /><p>לסרוק רק מהטלפון שמנהל את המשחק. אפשר גם לשחק ממנו.</p><button className="btn">סגירה</button></div></div>}
    </div>
  );
}
