"use client";
import { SONG_OF } from "./types";
import type { Album } from "./types";
import { INK, tilt, tint } from "@/components/ui";

const F = '"Heebo Variable", sans-serif';
/** מצייר את האלבום כתמונה אחת לאורך */
export async function download(al: Album) {
  const W = 1080, M = 70, IN = W - 2 * M;
  await Promise.all([document.fonts.load(`900 60px ${F}`, "אב12"), document.fonts.load(`500 30px ${F}`, "אב12")]);
  const pics = new Map<string, HTMLImageElement>();
  await Promise.all(al.people.flatMap((p) => p.photos).map(async (p) => { const i = new Image(); i.src = `/api/img/${p.id}`; try { await i.decode(); pics.set(p.id, i); } catch { /* מדלגים */ } }));

  const run = (x: CanvasRenderingContext2D, draw: boolean) => {
    x.direction = "rtl"; x.textBaseline = "alphabetic";
    let y = 130;
    const wrap = (t: string, w: number) => { const out: string[] = []; let l = ""; for (const word of t.split(" ")) { const n = l ? `${l} ${word}` : word; if (x.measureText(n).width > w && l) { out.push(l); l = word; } else l = n; } if (l) out.push(l); return out; };
    const text = (t: string, size: number, wt: number, color: string, right = W - M, w = IN, lh = 1.3) => { x.font = `${wt} ${size}px ${F}`; x.textAlign = "right"; x.fillStyle = color; for (const l of wrap(t, w)) { if (draw) x.fillText(l, right, y); y += size * lh; } };
    const pol = (cx: number, top: number, w: number, h: number, n: number, cap: string, paint: () => void) => {
      if (!draw) return;
      const pw = w + 32, ph = h + 90;
      x.save(); x.translate(cx, top + ph / 2); x.rotate((tilt(n) * Math.PI) / 180 * 0.8); x.translate(-pw / 2, -ph / 2);
      x.shadowColor = "rgba(21,18,15,.2)"; x.shadowBlur = 26; x.shadowOffsetY = 10; x.fillStyle = "#fff"; x.fillRect(0, 0, pw, ph);
      x.shadowColor = "transparent"; x.translate(16, 16); paint();
      let s = 32; x.textAlign = "center"; x.fillStyle = "#2b2622";
      do { x.font = `800 ${s}px ${F}`; s -= 2; } while (x.measureText(cap).width > w && s > 14);
      x.fillText(cap, w / 2, h + 48); x.restore();
    };
    text("הפילם של 2026", 104, 900, "#2b2622"); y += 30;
    for (const p of al.people) {
      y += 30; if (draw) { x.fillStyle = tint(p.tint); x.fillRect(0, y - 60, W, 150); } y += 50;
      text(p.name, 76, 900, "#2b2622"); y += 24;
      if (p.words) text(p.words.join(" · "), 40, 800, "#2b2622");
      y += 6;
      const ph = p.photos.filter((q) => pics.has(q.id));
      if (ph.length) {
        const s = ph.reduce((a, q) => a + q.w / q.h, 0), n = ph.length;
        const h = Math.min(640, (IN - n * 32 - (n - 1) * 24) / s);
        const tot = h * s + n * 32 + (n - 1) * 24; let r = W / 2 + tot / 2;
        ph.forEach((q, i) => { const w = (h * q.w) / q.h; pol(r - (w + 32) / 2, y, w, h, p.tint + i, q.caption, () => x.drawImage(pics.get(q.id)!, 0, 0, w, h)); r -= w + 56; });
        y += h + 170;
      } else if (p.moment) {
        const w = 560, h = 470, m = p.moment;
        pol(W / 2, y, w, h, p.tint, "", () => {
          x.fillStyle = tint(p.tint); x.fillRect(0, 0, w, h); x.fillStyle = INK; x.font = `900 46px ${F}`; x.textAlign = "center";
          const ls = wrap(m, w - 70); ls.forEach((l, i) => x.fillText(l, w / 2, h / 2 + 16 + (i - (ls.length - 1) / 2) * 58));
        });
        y += h + 170;
      } else y += 30;
      const pair = (k: string, v: string) => { text(k, 26, 500, "#6b645d"); y += 6; text(v, 40, 800, "#2b2622"); y += 18; };
      if (p.ach) pair("ההישג של 2026", p.ach);
      if (p.song) pair(SONG_OF[p.song.k], p.song.t);
      if (p.wish) pair("שיקרה ב-2027", p.wish);
      if (p.fate) pair("התחזית הרשמית", p.fate);
      if (p.thanks.length) { text("תודה על", 26, 500, "#6b645d"); y += 6; for (const t of p.thanks) { text(`${t.text} (${t.from})`, 32, 500, "#2b2622"); y += 6; } }
      y += 20;
    }
    return y + 40;
  };
  const probe = document.createElement("canvas").getContext("2d")!;
  const H = run(probe, false);
  const k = Math.min(1.5, 16000 / H, Math.sqrt(16_000_000 / (W * H)));
  const c = document.createElement("canvas"); c.width = Math.round(W * k); c.height = Math.round(H * k);
  const x = c.getContext("2d")!; x.scale(k, k); x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
  run(x, true);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.9));
  if (!blob) throw new Error("canvas");
  const file = new File([blob], "lifney-hatzot-2026.jpg", { type: "image/jpeg" });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if ((e as Error).name === "AbortError") return; }
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
}
