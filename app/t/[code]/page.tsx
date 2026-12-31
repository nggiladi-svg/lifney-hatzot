"use client";
import { use, useEffect, useState } from "react";
import { getKeys, post, setKeys, useAwake, useSound, useTable } from "@/lib/client";
import { HostBar, HostPanel, useHost } from "@/components/Host";
import { Quiz } from "@/components/Quiz";
import { Stage } from "@/components/Stage";
import { Icon } from "@/components/ui";
import { LIM, type View } from "@/lib/types";

export default function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const h = new URLSearchParams(location.hash.slice(1)).get("h");
    if (h) { setKeys(code, { h }); history.replaceState(null, "", location.pathname); }
    setOk(true);
  }, [code]);
  return ok ? <Phone code={code} /> : null;
}

function Phone({ code }: { code: string }) {
  const t = useTable(code);
  const h = useHost(t);
  const { view, error } = t;
  const sound = useSound(!!getKeys(code).h);
  const [tab, setTab] = useState<"table" | "quiz">("table");
  const [only, setOnly] = useState(false);
  const [vote, setVote] = useState<{ at: string; s: number } | null>(null);
  const [verr, setVerr] = useState("");
  useAwake();

  if (error && !view) return <main className="ph-page center"><h1>{error.message}</h1><a className="btn" href="/">למסך הראשי</a></main>;
  if (!view) return <main className="ph-page center"><p className="hint">{t.offline ? "אין חיבור. מנסים שוב…" : "רגע…"}</p></main>;

  const net = t.offline && <p className="net" role="status">החיבור נפל. מנסים לחזור, והכול שמור.</p>;
  if (!view.you && !(view.host && only)) return <>{net}<Join code={code} view={view} done={t.refresh} only={() => setOnly(true)} /></>;
  if (view.you && !view.you.ok) return <main className="ph-page center">{net}<h1>עוד רגע בפנים</h1><p className="lead">המשחק כבר התחיל, ומחכים לאישור ממי שפתח את השולחן.</p></main>;

  if (view.phase === "gather") {
    const player = view.you ? <Quiz t={t} view={{ ...view, you: view.you }} /> : null;
    if (!view.host) return <>{net}{player}</>;
    return <>{net}
      {view.you && <div className="tabs" role="tablist">{([["table", "השולחן"], ["quiz", "השאלון שלי"]] as const).map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}{k === "table" && !!view.pending?.length && <i className="dot" />}</button>)}</div>}
      {/* שתי הלשוניות נשארות חיות, כדי שהעלאה לא תיעצר */}
      <div hidden={!!view.you && tab !== "table"}><main className="ph-page"><HostPanel view={view} h={h} /></main></div>
      {player && <div hidden={tab !== "quiz"}>{player}</div>}
    </>;
  }

  const id = `${view.run}:${view.idx}`;
  const shown = { ...view, vote: vote?.at === id ? vote.s : view.vote };
  const onVote = view.you ? async (s: number) => {
    setVote({ at: id, s }); setVerr("");
    try { await t.act({ type: "vote", v: s, run: view.run, idx: view.idx }); }
    catch (e) { setVote(null); setVerr((e as Error).message); setTimeout(() => setVerr(""), 3000); t.refresh(); }
  } : undefined;
  return (
    <main className={`ph-play ${view.host ? "with-bar" : ""}`}>
      {net}
      <button className="icon mute" aria-label={sound.on ? "להשתיק" : "להפעיל צליל"} onClick={sound.toggle}><Icon n={sound.on ? "sound" : "mute"} /></button>
      {view.stage && <Stage view={shown} stage={view.stage} tv={false} now={t.now} onVote={onVote} shutter={sound.shutter} />}
      {verr && <p className="net" role="alert">{verr}</p>}
      {view.host && <HostBar view={view} h={h} />}
    </main>
  );
}

function Join({ code, view, done, only }: { code: string; view: View; done: () => void; only: () => void }) {
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="ph-page center join">
      <p className="lead">שולחן <b dir="ltr">{code}</b></p>
      <h1>איך קוראים לך?</h1>
      <form onSubmit={async (e) => {
        e.preventDefault(); if (busy) return; setBusy(true); setErr("");
        try { const r = await post<{ token: string }>(`/api/t/${code}/join`, { name }, code); setKeys(code, { p: r.token }); done(); }
        catch (x) { setErr((x as Error).message); setBusy(false); }
      }}>
        <input className="namein" value={name} maxLength={LIM.name} autoFocus autoComplete="given-name" enterKeyHint="go" aria-label="השם שלך" onChange={(e) => setName(e.target.value)} />
        <button className="btn big" disabled={busy || !name.trim()}>{busy ? "נכנסים…" : "לשולחן"}</button>
      </form>
      {err && <p className="err" role="alert">{err}</p>}
      {view.phase === "play" && <p className="hint">המשחק כבר התחיל. אפשר להצטרף באישור.</p>}
      {view.host && <button className="link" onClick={only}>רק לנהל, בלי לשחק</button>}
    </main>
  );
}
