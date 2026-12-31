"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { call, Fail, getKeys, local, post } from "./client";
import type { Own } from "./types";

export type Item = { id: string; caption: string; src: string; state: "prep" | "up" | "ok" | "err" | "lost" };

// התמונות המוקטנות נשמרות בטלפון, כדי שרענון באמצע העלאה לא יאבד אותן
const db = () => new Promise<IDBDatabase>((res, rej) => {
  const r = indexedDB.open("lifney-hatzot", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("p");
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
async function idb<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  try {
    const d = await db();
    return await new Promise<T>((res, rej) => { const q = fn(d.transaction("p", mode).objectStore("p")); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  } catch { return undefined; }
}
const keep = async (id: string, b: Blob) => { const a = await b.arrayBuffer(); await idb("readwrite", (s) => s.put(a, id)); };
const recall = async (id: string) => { const a = await idb<ArrayBuffer>("readonly", (s) => s.get(id)); return a ? new Blob([a], { type: "image/jpeg" }) : null; };
const forget = (id: string) => idb("readwrite", (s) => s.delete(id));

export const newId = () => {
  const b = crypto.getRandomValues(new Uint8Array(18));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_");
};

/** ציור מחדש על קנבס: מקטין, מיישר לפי הכיוון, ומשאיר בחוץ את כל נתוני המיקום */
export async function shrink(file: Blob, max = 1200): Promise<Blob> {
  const viaImg = async (b: Blob) => {
    const url = URL.createObjectURL(b);
    try { const i = new Image(); i.src = url; await i.decode(); if (!i.naturalWidth) throw 0; return i; }
    finally { setTimeout(() => URL.revokeObjectURL(url), 20_000); }
  };
  let src: HTMLImageElement | ImageBitmap;
  try { src = await viaImg(file); }
  catch {
    const { heicTo } = await import("heic-to/next");
    src = await heicTo({ blob: file, type: "bitmap" });
  }
  const w = src instanceof HTMLImageElement ? src.naturalWidth : src.width;
  const h = src instanceof HTMLImageElement ? src.naturalHeight : src.height;
  const k = Math.min(1, max / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  const x = c.getContext("2d")!;
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  x.imageSmoothingQuality = "high";
  x.drawImage(src, 0, 0, c.width, c.height);
  const out = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.84));
  c.width = c.height = 0;
  if (!out) throw new Error("canvas");
  return out;
}

export function usePhotos(code: string, own: Own | undefined) {
  const [items, set] = useState<Item[]>([]);
  const ref = useRef<Item[]>([]);
  const ready = useRef(false);
  const chain = useRef(Promise.resolve());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // תמונות שנבחרו ועוד לא הוקטנו: המקור נשמר בטלפון עד שההקטנה מסתיימת
  const rawKey = `lh:raw:${code}:${(getKeys(code).p ?? "").slice(0, 8)}`;
  const raws = useCallback((f?: (x: string[]) => string[]) => {
    let x: string[] = [];
    try { x = JSON.parse(local.get(rawKey) ?? "[]"); } catch { /* */ }
    if (f) { x = f(x); local.set(rawKey, JSON.stringify(x)); }
    return x;
  }, [rawKey]);

  const update = useCallback((f: (x: Item[]) => Item[]) => { ref.current = f(ref.current); set(ref.current); }, []);
  const patch = useCallback((id: string, p: Partial<Item>) => update((x) => x.map((i) => (i.id === id ? { ...i, ...p } : i))), [update]);

  // שמירת הרשימה בתור, כדי ששינוי ישן לא ידרוס חדש
  const save = useCallback((wait = 0) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      chain.current = chain.current.then(async () => {
        for (let n = 0; n < 6; n++) {
          try { await post(`/api/t/${code}/act`, { type: "photos", list: ref.current.filter((i) => i.state !== "prep" && i.state !== "lost").map(({ id, caption }) => ({ id, caption })) }, code); return; }
          catch (e) { const s = (e as Fail).status; if (s >= 400 && s < 500) return; await new Promise((r) => setTimeout(r, 1500)); }
        }
      });
    }, wait);
  }, [code]);

  const send = useCallback(async (id: string, blob: Blob) => {
    patch(id, { state: "up" });
    for (let n = 0; n < 3; n++) {
      if (!ref.current.some((i) => i.id === id)) return;
      try {
        await call(`/api/t/${code}/photo?id=${id}`, { method: "POST", body: blob, headers: { "Content-Type": "image/jpeg" } }, code, 45_000);
        patch(id, { state: "ok" });
        forget(id);
        return;
      } catch (e) {
        const s = (e as Fail).status;
        if (s >= 400 && s < 500) break;
        await new Promise((r) => setTimeout(r, 1200 * (n + 1)));
      }
    }
    patch(id, { state: "err" });
  }, [code, patch]);

  const prepare = useCallback(async (id: string, f: Blob) => {
    try {
      const b = await shrink(f);
      if (ref.current.some((i) => i.id === id)) {
        await keep(id, b);
        patch(id, { src: URL.createObjectURL(b), state: "up" });
        save();
        send(id, b);
      }
    } catch { patch(id, { state: "lost" }); }
    raws((x) => x.filter((i) => i !== id));
    forget(`raw:${id}`);
  }, [patch, raws, save, send]);

  useEffect(() => {
    if (ready.current || !own) return;
    ready.current = true;
    const list = own.photos ?? [];
    update((cur) => [...list.map((p): Item => ({ id: p.id, caption: p.caption, src: p.ready ? `/api/img/${p.id}` : "", state: p.ready ? "ok" : "up" })), ...cur]);
    for (const p of list) if (!p.ready) recall(p.id).then((b) => {
      if (!b) return patch(p.id, { state: "lost" });
      patch(p.id, { src: URL.createObjectURL(b) });
      send(p.id, b);
    });
    const left = raws().filter((id) => !list.some((p) => p.id === id)).slice(0, 3 - list.length);
    update((cur) => [...cur, ...left.map((id): Item => ({ id, caption: "", src: "", state: "prep" }))]);
    (async () => { for (const id of left) { const b = await recall(`raw:${id}`); if (b) await prepare(id, b); else { raws((x) => x.filter((i) => i !== id)); patch(id, { state: "lost" }); } } })();
  }, [own, patch, prepare, raws, send, update]);

  const add = useCallback(async (files: File[], replace?: string) => {
    const room = replace ? 1 : 3 - ref.current.length;
    const take = files.slice(0, room).map((f) => ({ f, id: newId() }));
    if (!take.length) return;
    const old = replace ? ref.current.find((i) => i.id === replace) : undefined;
    const fresh = take.map(({ id }): Item => ({ id, caption: old?.caption ?? "", src: "", state: "prep" }));
    update((x) => (replace ? x.map((i) => (i.id === replace ? fresh[0] : i)) : [...x, ...fresh]));
    raws((x) => [...x, ...take.map((t) => t.id)]);
    await Promise.all(take.map(({ f, id }) => keep(`raw:${id}`, f).catch(() => {})));
    // אחת אחת, כדי לא להפיל טלפונים עם מעט זיכרון
    for (const { f, id } of take) await prepare(id, f);
  }, [prepare, raws, update]);

  const retry = useCallback(async (id: string) => {
    const b = await recall(id) ?? await fetch(ref.current.find((i) => i.id === id)?.src ?? "").then((r) => r.blob()).catch(() => null);
    if (b?.size) { save(); send(id, b); } else patch(id, { state: "lost" });
  }, [patch, save, send]);

  return {
    items, add, retry,
    remove: (id: string) => { update((x) => x.filter((i) => i.id !== id)); forget(id); raws((x) => x.filter((i) => i !== id)); save(); },
    move: (id: string, d: number) => {
      update((x) => { const a = [...x], i = a.findIndex((p) => p.id === id), j = i + d; if (j < 0 || j >= a.length) return x; [a[i], a[j]] = [a[j], a[i]]; return a; });
      save(300);
    },
    caption: (id: string, caption: string) => { patch(id, { caption }); save(700); },
  };
}
