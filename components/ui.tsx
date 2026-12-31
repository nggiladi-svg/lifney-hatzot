"use client";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import QRCode from "qrcode";

export const TINTS = ["#f23c0f", "#1d4ed8", "#0a7a4b", "#ffb800", "#d81e5b", "#0e7490", "#ff7a59", "#3f6212", "#7a2e0e", "#111827"];
export const tint = (n: number) => TINTS[((n % TINTS.length) + TINTS.length) % TINTS.length];
export const ink = (n: number) => (["#ffb800", "#ff7a59"].includes(tint(n)) ? "#15120f" : "#fff");
export const tilt = (n: number) => [-2.2, 1.6, -1.1, 2.4, -1.7, 1.2][((n % 6) + 6) % 6];

/** פולארויד. התמונה תמיד שלמה, לאורך או לרוחב. */
export function Polaroid({ src, ar = 1, text, bg = 0, caption, n = 0, develop, cls = "", style, children, wait }: {
  src?: string; ar?: number; text?: string; bg?: number; caption?: string; n?: number; develop?: "slow" | "fast"; cls?: string; style?: CSSProperties; children?: ReactNode; wait?: number;
}) {
  const [ready, setReady] = useState(!src);
  const [bad, setBad] = useState(0);
  return (
    <figure className={`pol ${cls}`} style={{ "--ar": ar, "--tilt": `${tilt(n)}deg`, "--wait": `${wait ?? 0}s`, ...style } as CSSProperties}>
      <div className={`film ${develop ? `dev-${develop}` : ""} ${ready ? "go" : ""}`} style={text ? { background: tint(bg), color: ink(bg) } : undefined}>
        {src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={bad ? `${src}?r=${bad}` : src} alt={caption || "תמונה"} draggable={false}
            ref={(el) => { if (el?.complete && el.naturalWidth) setReady(true); }}
            onLoad={() => setReady(true)} onError={() => { if (bad < 4) setTimeout(() => setBad(bad + 1), 1200); }} />
        )}
        {text && <p className={text.length > 60 ? "long" : ""}><bdi>{text}</bdi></p>}
        {children}
      </div>
      <figcaption><bdi>{caption}</bdi></figcaption>
    </figure>
  );
}

export function Qr({ url, label }: { url: string; label: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => { if (url) QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#15120f", light: "#ffffff" } }).then(setSvg); }, [url]);
  return <div className="qr" role="img" aria-label={label} dangerouslySetInnerHTML={{ __html: svg }} />;
}

const P: Record<string, string> = {
  sound: "M4 9v6h4l5 4V5L8 9H4zm12.5-1.5a6 6 0 0 1 0 9M19 5a9.5 9.5 0 0 1 0 14",
  mute: "M4 9v6h4l5 4V5L8 9H4zm12 0 5 6m0-6-5 6",
  full: "M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5",
  up: "M12 19V5m-6 6 6-6 6 6", down: "M12 5v14m-6-6 6 6 6-6",
  x: "M6 6l12 12M18 6 6 18", swap: "M4 8h14l-4-4m6 12H6l4 4", check: "M5 12.5l5 5L19 7", plus: "M12 5v14M5 12h14",
};
export const Icon = ({ n }: { n: keyof typeof P | string }) => (
  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>
);

export function Confetti() {
  const [c, set] = useState<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (!c || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const x = c.getContext("2d")!;
    const W = (c.width = innerWidth), H = (c.height = innerHeight), u = Math.max(7, Math.min(W, H) / 85);
    const colors = ["#f23c0f", "#f23c0f", "#15120f", "#ffb800", "#1d4ed8", "#f3c7b8"];
    const bits = Array.from({ length: Math.round(Math.min(120, W / 10 + 40)) }, () => ({
      x: Math.random() * W, y: -Math.random() * H * 1.1, v: 0.09 + Math.random() * 0.1, s: Math.random() * 6.3, w: 0.0012 + Math.random() * 0.002, c: colors[Math.floor(Math.random() * colors.length)], k: 0.7 + Math.random() * 0.8,
    }));
    let raf = 0, last = performance.now();
    const t0 = last;
    const draw = (t: number) => {
      const dt = Math.min(50, t - last); last = t;
      x.clearRect(0, 0, W, H);
      let alive = false;
      for (const b of bits) {
        b.y += b.v * dt * (H / 900); b.s += b.w * dt;
        if (b.y > H + 30 && t - t0 < 7000) b.y = -30;
        if (b.y < H + 30) alive = true;
        x.save(); x.translate(b.x + Math.sin(b.s) * u * 3, b.y); x.rotate(b.s); x.scale(1, Math.cos(b.s * 1.7));
        x.fillStyle = b.c; x.fillRect(-u * b.k, -u * b.k * 0.6, u * 2 * b.k, u * 1.2 * b.k); x.restore();
      }
      if (alive) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [c]);
  return <canvas ref={set} className="confetti" aria-hidden="true" />;
}
