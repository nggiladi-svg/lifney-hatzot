"use client";
import { SONG_OF, type AlbumPerson } from "@/lib/types";
import { ICONS } from "@/lib/icons";
import { Buddy, Polaroid, tint } from "./ui";

/** קיר הפולארוידים, מסודר לפי אנשים */
export function Wall({ people }: { people: AlbumPerson[] }) {
  return (
    <div className="wall">
      {people.map((p) => (
        <section key={p.tint} style={{ "--c": tint(p.tint) } as React.CSSProperties}>
          <div className="w-head"><Buddy s={p.tint} face={p.face} /><h3><bdi>{p.name}</bdi></h3><span className="w-icon">{ICONS[p.face]?.[0]}</span></div>
          {p.words && <p className="w-words">{p.words.map((w, i) => <span key={i}><bdi>{w}</bdi></span>)}</p>}
          <div className="w-photos">
            {p.photos.map((x, i) => <Polaroid key={x.id} src={`/api/img/${x.id}`} ar={x.w / x.h} caption={x.caption} n={p.tint + i} />)}
            {p.moment && <Polaroid cls="moment" text={p.moment} bg={p.tint} n={p.tint + 3} caption="הרגע שלי" />}
          </div>
          {(p.ach || p.wish || p.fate || p.song) && <dl>
            {p.ach && <div><dt>ההישג של 2026</dt><dd><bdi>{p.ach}</bdi></dd></div>}
            {p.song && <div><dt>{SONG_OF[p.song.k]}</dt><dd><bdi>{p.song.t}</bdi></dd></div>}
            {p.wish && <div><dt>שיקרה ב-2027</dt><dd><bdi>{p.wish}</bdi></dd></div>}
            {p.fate && <div><dt>התחזית הרשמית</dt><dd><bdi>{p.fate}</bdi></dd></div>}
          </dl>}
          {!!p.thanks.length && <ul className="w-thx"><li className="lead">תודה על</li>{p.thanks.map((t, i) => <li key={i}><bdi>{t.text}</bdi> <b><bdi>{t.from}</bdi></b></li>)}</ul>}
        </section>
      ))}
    </div>
  );
}
