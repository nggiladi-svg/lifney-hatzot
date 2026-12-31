"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Connect() {
  const nav = useRouter();
  const [code, setCode] = useState("");
  return (
    <main className="ph-page center join wide">
      <h1>מה קוד השולחן?</h1>
      <p className="lead">המסך הזה יהיה הטלוויזיה של המשחק.</p>
      <form onSubmit={(e) => { e.preventDefault(); if (code.length === 4) nav.push(`/tv/${code}`); }}>
        <input className="codein" dir="ltr" inputMode="numeric" autoFocus autoComplete="off" maxLength={4} placeholder="0000" aria-label="קוד בן 4 ספרות" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))} />
        <button className="btn big" disabled={code.length < 4}>לחבר</button>
      </form>
    </main>
  );
}
