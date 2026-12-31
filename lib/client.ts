"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { View } from "./types";

export type Keys = { p?: string; h?: string; s?: string };
const ls = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* מצב פרטי */ } },
  del(k: string) { try { localStorage.removeItem(k); } catch { /* */ } },
};
export const local = ls;
const mem: Record<string, Keys> = {};
export function getKeys(code: string): Keys {
  if (mem[code]) return mem[code];
  try { return (mem[code] = JSON.parse(ls.get(`lh:${code}`) ?? "{}")); } catch { return (mem[code] = {}); }
}
export function setKeys(code: string, k: Keys) {
  mem[code] = { ...getKeys(code), ...k };
  ls.set(`lh:${code}`, JSON.stringify(mem[code]));
  if (k.p || k.h) ls.set("lh:last", JSON.stringify({ code, at: Date.now() }));
}

export class Fail extends Error { constructor(public status: number, m: string) { super(m); } }

export async function call<T = Record<string, unknown>>(url: string, init: RequestInit = {}, code?: string, ms = 12000): Promise<T> {
  const k = code ? getKeys(code) : {};
  const headers = new Headers(init.headers);
  if (k.p) headers.set("x-p", k.p);
  if (k.h) headers.set("x-h", k.h);
  if (k.s) headers.set("x-s", k.s);
  let r: Response;
  try { r = await fetch(url, { ...init, headers, cache: "no-store", signal: AbortSignal.timeout(ms) }); }
  catch { throw new Fail(0, "אין חיבור כרגע. מנסים שוב."); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Fail(r.status, j.error ?? "משהו נתקע. מנסים שוב.");
  return j as T;
}
export const post = <T = Record<string, unknown>>(url: string, data: unknown, code?: string) =>
  call<T>(url, { method: "POST", body: JSON.stringify(data) }, code);

export function useTable(code: string) {
  const [view, setView] = useState<View | null>(null);
  const [error, setError] = useState<Fail | null>(null);
  const [offline, setOffline] = useState(false);
  const offset = useRef(0);
  const v = useRef("");
  const seq = useRef(0), shown = useRef(0);
  const fails = useRef(0);

  const pull = useCallback(async () => {
    const n = ++seq.current;
    const t0 = Date.now();
    try {
      const r = await call<View | { same: true; now: number }>(`/api/t/${code}?v=${v.current}`, {}, code, 8000);
      if (n < shown.current) return;
      shown.current = n;
      const est = r.now - (t0 + Date.now()) / 2;
      offset.current = offset.current ? offset.current * 0.7 + est * 0.3 : est;
      if (!("same" in r)) { v.current = r.v; setView(r); }
      fails.current = 0; setOffline(false); setError(null);
    } catch (e) {
      const f = e as Fail;
      if (f.status === 404 || f.status === 429) setError(f);
      else if (++fails.current > 2) setOffline(true);
    }
  }, [code]);

  const refresh = useCallback(() => { v.current = ""; return pull(); }, [pull]);

  useEffect(() => {
    let stop = false, t: ReturnType<typeof setTimeout>;
    const loop = async () => {
      if (stop) return;
      if (document.visibilityState === "visible") await pull();
      if (!stop) t = setTimeout(loop, 1500);
    };
    loop();
    const wake = () => { if (document.visibilityState === "visible") pull(); };
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    window.addEventListener("pageshow", wake);
    return () => { stop = true; clearTimeout(t); document.removeEventListener("visibilitychange", wake); window.removeEventListener("online", wake); window.removeEventListener("pageshow", wake); };
  }, [pull]);

  const act = useCallback(async (data: Record<string, unknown>) => {
    const r = await post(`/api/t/${code}/act`, data, code);
    await pull();
    return r;
  }, [code, pull]);

  const now = useCallback(() => Date.now() + offset.current, []);
  return { view, error, offline, act, refresh, now };
}
export type Table = ReturnType<typeof useTable>;

/** המסך לא נכבה באמצע */
export function useAwake() {
  useEffect(() => {
    let lock: { release(): Promise<void> } | null = null;
    const get = async () => {
      try { if (document.visibilityState === "visible") lock = await (navigator as unknown as { wakeLock?: { request(t: string): Promise<typeof lock> } }).wakeLock?.request("screen") ?? null; } catch { /* לא נתמך */ }
    };
    get();
    document.addEventListener("visibilitychange", get);
    document.addEventListener("pointerdown", get, { once: true });
    return () => { document.removeEventListener("visibilitychange", get); document.removeEventListener("pointerdown", get); lock?.release().catch(() => {}); };
  }, []);
}

let ctx: AudioContext | null = null;
export function useSound(def: boolean) {
  const [on, setOn] = useState(def);
  useEffect(() => {
    const s = ls.get("lh:sound");
    if (s) setOn(s === "1");
    const wake = () => { try { ctx ??= new AudioContext(); if (ctx.state === "suspended") ctx.resume(); } catch { /* */ } };
    document.addEventListener("pointerdown", wake);
    document.addEventListener("keydown", wake);
    return () => { document.removeEventListener("pointerdown", wake); document.removeEventListener("keydown", wake); };
  }, []);
  const toggle = () => setOn((x) => { ls.set("lh:sound", x ? "0" : "1"); return !x; });
  const shutter = useCallback(() => {
    if (!on || !ctx || ctx.state !== "running") return;
    const c = ctx;
    // שתי נקישות קצרות של תריס
    for (const [at, f, vol] of [[0, 2600, 0.16], [0.085, 1500, 0.11]]) {
      const len = Math.floor(c.sampleRate * 0.045);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len / 6));
      const src = c.createBufferSource(); src.buffer = buf;
      const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f; bp.Q.value = 0.9;
      const g = c.createGain(); g.gain.value = vol;
      src.connect(bp).connect(g).connect(c.destination);
      src.start(c.currentTime + at);
    }
  }, [on]);
  return { on, toggle, shutter };
}
