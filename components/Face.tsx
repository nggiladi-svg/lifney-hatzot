"use client";
import type { CSSProperties, ReactNode } from "react";

/** דיוקנאות מאוירים. הראשונים ניטרליים בכוונה, כי הם ניתנים כברירת מחדל לפי סדר ההצטרפות. */
export const FACES = 12;
const K = "#2b2622";
const L = ({ d, w = 2.4, c = K }: { d: string; w?: number; c?: string }) => <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
const F = ({ d, c = K }: { d: string; c?: string }) => <path d={d} fill={c} />;

type Who = { skin: string; hair: string; top: string; back?: ReactNode; front?: ReactNode; over?: ReactNode; brows: string; mouth: string; lid?: number; dress?: ReactNode };
const V = <F d="M41 79l9 13 9-13z" c="#fffaf2" />;
const Roll = ({ c }: { c: string }) => <path d="M38 72q12 7 24 0v11q-12 7-24 0z" fill={c} stroke={K} strokeOpacity=".18" strokeWidth="1.2" />;
const Specs = ({ r = 8.2 }: { r?: number }) => <><circle cx="41" cy="49" r={r} fill="#fff" fillOpacity=".25" stroke={K} strokeWidth="2.2" /><circle cx="59" cy="49" r={r} fill="#fff" fillOpacity=".25" stroke={K} strokeWidth="2.2" /><L d="M49 48q1-1 2 0M32.8 48l-3-1M67.2 48l3-1" w={2.2} /></>;
const curls = (pts: number[][], c: string) => <g fill={c}>{pts.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}</g>;

const WHO: Who[] = [
  // תלתלים קצרים
  { skin: "#e9b995", hair: "#5a3a2b", top: "#fffaf2", brows: "M36 40q5-3 9-1M55 39q5-2 9 1", mouth: "M44 65q6 4 13-1", front: curls([[33, 33, 8], [42, 26, 9], [53, 24, 9], [63, 29, 8], [68, 37, 5], [31, 41, 4.5]], "#5a3a2b"), dress: <Roll c="#fffaf2" /> },
  // כובע גרב
  { skin: "#f3cfae", hair: "#8a5a3c", top: "#5b7a8c", brows: "M36 41q5-1 9 0M55 38q5-3 9 0", mouth: "M45 65q7 1 11-3", front: <><F d="M29 47q-1-9 3-10h36q4 1 3 10l-4-8H33z" c="#8a5a3c" /><F d="M28 37q0-22 22-22t22 22z" c="#d9795d" /><path d="M27 32h46v8H27z" fill="#c4664b" /></> },
  // שיער לצד ומשקפיים
  { skin: "#f0c5a2", hair: "#2f2a2a", top: "#8d9f7c", brows: "M36 37q5-2 9 0M55 37q5-2 9 0", mouth: "M45 65q5 3 11 0", front: <F d="M28 47q-4-26 18-28 23-3 26 17l0 10q-4-3-5-10-17 1-28-8-3 10-7 11z" c="#2f2a2a" />, over: <Specs />, dress: V },
  // ברט
  { skin: "#d9a27c", hair: "#3a2a24", top: "#34302f", brows: "M36 41q4-4 9-2M55 40q5-1 9 1", mouth: "M46 66q5 1 9-2", lid: 1, front: <><F d="M28 50q-2-12 4-15h36q6 3 4 15l-5-12H33z" c="#3a2a24" /><path d="M24 35q2-19 28-19 27 0 25 13-1 7-14 6-16-3-39 0z" fill="#a8434a" /><L d="M52 16l2-5" w={3} c="#a8434a" /></>, dress: <Roll c="#e9ddcb" /> },
  // אפור וגלי
  { skin: "#f4d3b8", hair: "#b9b4b0", top: "#4a5d7a", brows: "M36 40q5-2 9 0M55 40q5-2 9 0", mouth: "M43 64q7 6 14 0", front: <F d="M28 48q-6-10 1-17 2-11 14-10 7-6 15-1 11-1 13 10 6 8 1 18-4-3-5-11-6-1-10-6-7 6-15 5-7 2-9 6-1 4-5 6z" c="#b9b4b0" />, over: <><L d="M31 52l3 2M69 52l-3 2" w={1.3} /></>, dress: V },
  // אפרו
  { skin: "#8d5a3c", hair: "#241c1a", top: "#e3b34f", brows: "M36 40q5-3 9-1M55 39q5-2 9 1", mouth: "M44 64q7 5 13 0", back: <circle cx="50" cy="38" r="29" fill="#241c1a" />, front: <F d="M30 44q2-14 20-14t20 14q3-20-20-20T30 44z" c="#241c1a" /> },
  // כובע רחב ומשקפי שמש
  { skin: "#e6b48f", hair: "#4b3327", top: "#fffaf2", brows: "", mouth: "M46 66q6 0 10-3", front: <><F d="M29 49q-2-9 3-13h36q5 4 3 13l-4-9H33z" c="#4b3327" /><path d="M15 36q35 9 70 0-2-5-15-6-2-16-20-16T30 30q-13 1-15 6z" fill="#e8d3a9" /><path d="M30.5 27q19 5 39 0l.5 5q-20 5-40 0z" fill={K} /></>, over: <><path d="M32 45h16v5a8 7 0 0 1-16 0zM52 45h16v5a8 7 0 0 1-16 0z" fill={K} /><L d="M30 45.500h40" w={2} /></> },
  // קצר ובהיר
  { skin: "#f6d8c0", hair: "#d8ae63", top: "#7d6a94", brows: "M36 39q5-2 9 1M55 37q5-3 9 0", mouth: "M45 64q6 4 12-1", lid: 1, front: <F d="M28 46q-3-24 17-26 6-5 14-1 15 4 12 27-4-2-4-9-5-2-7-6-13 6-27 5 1 7-5 10z" c="#d8ae63" /> },
  // קארה
  { skin: "#f1c9aa", hair: "#7a3b2a", top: "#34302f", brows: "M36 40q5-3 9-1M55 39q5-2 9 1", mouth: "M44 64q6 5 12 0", back: <F d="M25 42q0-24 25-24t25 24v24q-9 5-14 1H39q-5 4-14-1z" c="#7a3b2a" />, front: <F d="M30 48q-1-24 20-24t20 24q-3-3-3-9-17 2-34 0 0 6-3 9z" c="#7a3b2a" />, over: <g fill="#e3b34f"><circle cx="30.5" cy="60" r="2.2" /><circle cx="69.5" cy="60" r="2.2" /></g> },
  // אסוף אפור
  { skin: "#eec3a3", hair: "#8f8a88", top: "#b5656b", brows: "M36 39q5-3 9 0M55 39q5-3 9 0", mouth: "M44 64q7 4 12 0", back: <circle cx="50" cy="16" r="9" fill="#8f8a88" />, front: <F d="M29 48q-3-27 21-27t21 27q-4-3-5-10-9-2-16-10-7 8-16 10-1 7-5 10z" c="#8f8a88" />, over: <Specs r={7.6} />, dress: <g fill="#fffaf2">{[[39, 78], [44, 81.5], [50, 83], [56, 81.5], [61, 78]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.3" />)}</g> },
  // זקן
  { skin: "#dfa983", hair: "#46302a", top: "#6f8f86", brows: "M35 40q5-3 10-1M55 39q5-2 10 1", mouth: "", front: <><F d="M29 46q-3-26 21-26t21 26q-4-3-4-9-17-4-34 0 0 6-4 9z" c="#46302a" /><F d="M29.5 50q3 7 8 8 6-3 12.5-1 6.5-2 12.5 1 5-1 8-8 1 27-20.5 27T29.5 50z" c="#46302a" /><L d="M45 65q5 3 10 0" c="#f1c9b4" /></>, dress: V },
  // קירח, שפם ומשקפיים
  { skin: "#f2cdb0", hair: "#cfcac5", top: "#3f4a63", brows: "M36 37q5-2 9 0M55 37q5-2 9 0", mouth: "M46 69q4 2 8 0", front: <><F d="M29 52q-4-7-1-13 3 0 4 3zM71 52q4-7 1-13-3 0-4 3z" c="#cfcac5" /><F d="M50 60q-7-3-13 5 7 3 13-1 6 4 13 1-6-8-13-5z" c="#cfcac5" /><L d="M43 27q5-3 10-1" w={1.6} c="#fff" /></>, over: <Specs />, dress: <F d="M50 84l-8-4v8zM50 84l8-4v8z" c="#b5656b" /> },
];

const Eye = ({ x, lid }: { x: number; lid?: number }) => <g><ellipse cx={x} cy="49" rx="4.6" ry="3.6" fill="#fff" /><circle className="pupil" cx={x} cy="49" r="2.5" fill={K} />{lid ? <path d={`M${x - 5.2} 49.300a5.2 4.6 0 0 1 10.4 0z`} fill={K} fillOpacity=".55" /> : null}<L d={`M${x - 5} 48.500q5-6 10 0`} w={1.9} /></g>;

/** dark = רק מבט מתוך החושך, לפני שהפילם התפתח */
export function Face({ n, dark, cls = "" }: { n: number; dark?: boolean; cls?: string }) {
  const i = ((n % FACES) + FACES) % FACES, w = WHO[i];
  return (
    <svg className={`face ${cls}`} viewBox={dark ? "18 14 64 64" : "0 0 100 100"} aria-hidden="true" style={{ "--d": `${(i * 0.7) % 4}s` } as CSSProperties}>
      {dark ? <g className="eyes"><Eye x={41} /><Eye x={59} /></g> : <>
        {w.back}
        <path d="M12 100q2-20 26-22l12 3 12-3q24 2 26 22z" fill={w.top} />
        <path d="M42 64h16v14q-8 8-16 0z" fill={w.skin} /><path d="M42 70q8 5 16 0v4q-8 5-16 0z" fill={K} fillOpacity=".12" />
        <circle cx="29.5" cy="51" r="4.5" fill={w.skin} /><circle cx="70.5" cy="51" r="4.5" fill={w.skin} />
        <path d="M30 44q0-20 20-20t20 20v9q0 22-20 22T30 53z" fill={w.skin} />
        {w.dress}
        <g fill="#e2705f" fillOpacity=".2"><circle cx="37" cy="59" r="4.5" /><circle cx="63" cy="59" r="4.5" /></g>
        <g className="eyes"><Eye x={41} lid={w.lid} /><Eye x={59} lid={w.lid} /></g>
        <L d="M50.5 50q-1 5-2.5 7.5 1.5 1.5 4 .5" w={1.7} />
        {w.mouth && <L d={w.mouth} />}
        {w.front}{w.brows && <L d={w.brows} w={2.2} />}{w.over}
      </>}
    </svg>
  );
}

export const Glass = () => <svg className="glass" viewBox="0 0 60 90" aria-hidden="true"><path d="M8 8h44q0 30-22 32Q8 38 8 8z" fill="#fff" stroke={K} strokeWidth="4" strokeLinejoin="round" /><path d="M11 20h38q-4 17-19 18-15-1-19-18z" fill="#c4576a" /><path d="M30 40v36M16 80h28" stroke={K} strokeWidth="4" strokeLinecap="round" /></svg>;
