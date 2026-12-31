"use client";
import type { CSSProperties, ReactNode } from "react";

export const FACES = 10;
const K = "#15120f";
const line = { fill: "none", stroke: K, strokeWidth: 5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const Eye = ({ x, y, r = 11, p = 5 }: { x: number; y: number; r?: number; p?: number }) => <g><circle cx={x} cy={y} r={r} fill="#fff" stroke={K} strokeWidth="4" /><circle className="pupil" cx={x} cy={y} r={p} fill={K} /></g>;
const P = ({ d, ...o }: { d: string } & React.SVGProps<SVGPathElement>) => <path d={d} {...line} {...o} />;

const EYES: ReactNode[] = [
  <><Eye x={35} y={42} /><Eye x={65} y={42} /></>,
  <><Eye x={33} y={42} r={16} p={6} /><Eye x={67} y={44} r={9} p={4} /></>,
  <><Eye x={34} y={42} r={14} /><Eye x={66} y={42} r={14} /><P d="M48 42h4M20 40l-9-4M80 40l9-4" /></>,
  <><Eye x={35} y={44} /><Eye x={65} y={44} /><path d="M22 43a13 13 0 0 1 26 0zM52 43a13 13 0 0 1 26 0z" fill={K} /></>,
  <><Eye x={34} y={42} r={13} /><P d="M55 45q10-12 20 0" /></>,
  <><Eye x={42} y={40} r={12} p={5} /><Eye x={62} y={40} r={12} p={5} /></>,
  <><P d="M24 45q10-14 20 0M56 45q10-14 20 0" /></>,
  <><path d="M16 34h32v10a16 14 0 0 1-32 0zM52 34h32v10a16 14 0 0 1-32 0z" fill={K} /><P d="M10 34h80" /><path d="M23 39l8 0M59 39l8 0" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></>,
  <><Eye x={35} y={45} r={10} /><Eye x={65} y={45} r={10} /><P d="M22 24q12-9 24 2M56 30l22-2" strokeWidth={7} /></>,
  <><Eye x={50} y={40} r={20} p={8} /></>,
];
const MOUTHS: ReactNode[] = [
  <><path d="M30 64h40a20 20 0 0 1-40 0z" fill={K} /><path d="M35 64h30v6h-30z" fill="#fff" /></>,
  <P d="M38 74q8-10 14 0t14-2" />,
  <P d="M36 70q14 12 28-2" />,
  <P d="M40 72h20" />,
  <><P d="M32 66q18 18 36 0" /><path d="M50 74q0 17 9 15t5-19z" fill="#ff5d73" stroke={K} strokeWidth="4" /></>,
  <ellipse cx="52" cy="72" rx="8" ry="11" fill={K} />,
  <><path d="M50 62q-8-9-18-2-6 5-12 1 4 14 17 13 9-1 13-7 4 6 13 7 13 1 17-13-6 4-12-1-10-7-18 2z" fill={K} /><P d="M42 82q8 6 16 0" /></>,
  <P d="M34 72q22 8 32-8" />,
  <><path d="M32 66q18-8 36 0l-3 13q-15 5-30 0z" fill="#fff" stroke={K} strokeWidth="5" strokeLinejoin="round" /><P d="M33 73h34M44 64v16M56 64v16" strokeWidth={3} /></>,
  <><P d="M34 68q16 14 32 0" /><path d="M44 73h12v9h-12z" fill="#fff" stroke={K} strokeWidth="4" /></>,
];

/** פרצוף מצחיק. dark = רק עיניים שמציצות מהחושך, לפני שהפילם התפתח */
export function Face({ n, dark, cls = "" }: { n: number; dark?: boolean; cls?: string }) {
  const i = ((n % FACES) + FACES) % FACES;
  return (
    <svg className={`face ${cls}`} viewBox="0 0 100 100" aria-hidden="true" style={{ "--d": `${(i * 0.7) % 4}s` } as CSSProperties}>
      {dark ? <g className="peek"><ellipse cx="37" cy="50" rx="9" ry="11" fill="#fff" /><ellipse cx="63" cy="50" rx="9" ry="11" fill="#fff" /><circle className="pupil" cx="37" cy="50" r="5" fill={K} /><circle className="pupil" cx="63" cy="50" r="5" fill={K} /></g>
        : <><g className="eyes">{EYES[i]}</g><g className="mouth">{MOUTHS[i]}</g></>}
    </svg>
  );
}

export const Glass = () => <svg className="glass" viewBox="0 0 60 90" aria-hidden="true"><path d="M8 8h44q0 30-22 32Q8 38 8 8z" fill="#fff" stroke={K} strokeWidth="5" strokeLinejoin="round" /><path d="M11 20h38q-4 17-19 18-15-1-19-18z" fill="#ffc91a" /><path d="M30 40v36M16 80h28" stroke={K} strokeWidth="5" strokeLinecap="round" /></svg>;
