"use client";
import { use, useEffect, useState } from "react";
import { call } from "@/lib/client";
import { share } from "@/components/Host";
import { Wall } from "@/components/Wall";
import type { Album } from "@/lib/types";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [al, setAl] = useState<Album | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () => { setErr(""); call<Album>(`/api/album/${encodeURIComponent(id)}`).then(setAl).catch((e) => setErr(e.message)); };
  useEffect(load, [id]);
  if (err && !al) return <main className="ph-page center"><h1>{err}</h1><button className="btn" onClick={load}>לנסות שוב</button></main>;
  if (!al) return <main className="ph-page center"><p className="hint">מפתחים את הפילם…</p></main>;
  return (
    <main className="album">
      <header><h1>הפילם של 2026</h1>
        <div className="al-act"><button className="btn" onClick={() => share(`${location.origin}/album/${id}`, "האלבום שלנו מהערב")}>לשתף קישור</button>
          <button className="btn line" disabled={busy} onClick={async () => { setBusy(true); setErr(""); try { await (await import("@/lib/poster")).download(al); } catch { setErr("ההורדה לא הצליחה. צילום מסך תמיד עובד."); } setBusy(false); }}>{busy ? "מכינים…" : "להוריד כתמונה"}</button></div>
        {err && <p className="err" role="alert">{err}</p>}
        <p className="hint">כל מי שיש לו את הקישור רואה את האלבום. הוא נמחק אחרי 30 יום.</p>
      </header>
      <Wall people={al.people} />
    </main>
  );
}
