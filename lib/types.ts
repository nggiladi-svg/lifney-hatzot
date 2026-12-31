export const MAX = 10;
export const LIM = { name: 16, word: 18, moment: 140, ach: 120, thanks: 160, wish: 120, caption: 40, song: 70 };

export type Round = "who" | "poll" | "photo" | "song" | "deep" | "thx" | "fate" | "wish" | "count" | "album";
export type Step =
  | { k: "cheers"; g: string; r: Round }
  | { k: "who"; g: string; r: Round; s: number; n: number; of: number; open: boolean }
  | { k: "song"; g: string; r: Round; s: number; n: number; of: number; open: boolean }
  | { k: "poll"; g: string; r: Round; i: number; open: boolean }
  | { k: "photo"; g: string; r: Round; s: number; n: number; of: number; open: boolean; id?: string; solo?: boolean }
  | { k: "thx"; g: string; r: Round; s: number; from: number[]; n: number }
  | { k: "deep"; g: string; r: Round; s: number; i: number; n: number; of: number }
  | { k: "fate"; g: string; r: Round; s: number; f: number; n: number; of: number }
  | { k: "wish"; g: string; r: Round; s: number[]; n: number; of: number }
  | { k: "count"; g: string; r: Round; go: boolean }
  | { k: "album"; g: string; r: Round };

export type State = { phase: "gather" | "play"; locked: boolean; run: number; idx: number; at: number; script: Step[] };

export type Photo = { id: string; w: number; h: number; caption: string };
export type Draft = { id: string; caption: string };

export type Pub = { s: number; name: string; on: boolean; bot: boolean; face: number; done: boolean; uploading: number };
export type Name = { s: number; name: string };

export type Stage =
  | { k: "cheers"; r: Round }
  | { k: "who"; n: number; of: number; open: boolean; words: string[]; options: Name[]; voted: number; voters: number; yours: boolean; s?: number; name?: string; right?: string[] }
  | { k: "song"; n: number; of: number; open: boolean; song: Song; options: Name[]; voted: number; voters: number; yours: boolean; s?: number; name?: string; right?: string[] }
  | { k: "poll"; i: number; open: boolean; q: string; options: Name[]; tally: Record<number, number>; voted: number; voters: number }
  | { k: "photo"; n: number; of: number; open: boolean; solo: boolean; photo?: Photo; moment?: string; options: Name[]; voted: number; voters: number; yours: boolean; s?: number; name?: string; tint: number; more?: Photo[]; ach?: string; right?: string[] }
  | { k: "deep"; s: number; name: string; q: string; small: string; n: number; of: number; yours: boolean }
  | { k: "fate"; s: number; name: string; text: string; n: number; of: number; yours: boolean }
  | { k: "thx"; s: number; name: string; total: number; notes: { from: string; text: string }[]; yours: boolean }
  | { k: "wish"; n: number; of: number; items: { s: number; name: string; text: string }[] }
  | { k: "count"; go: boolean }
  | { k: "album"; id: string; people: AlbumPerson[] };

/** k = מקום ב-SONGS */
export type Song = { k: number; t: string };
export const SONGS = ["היה אצלי בריפיט", "הכי אהוב השנה", "מתאר את השנה שלי"];
export const SONG_OF = ["השיר שהיה בריפיט", "השיר הכי אהוב השנה", "השיר שמתאר את השנה"];
export type Own = { song?: Song; words?: string[]; moment?: string; photos?: (Draft & { ready: boolean })[]; ach?: string; wish?: string; thanks: Record<number, string>; done: boolean };

export type View = {
  v: string; now: number; code: string; demo: boolean;
  phase: State["phase"]; locked: boolean; run: number; idx: number; at: number; total: number;
  players: Pub[];
  stage: Stage | null;
  you: { s: number; name: string; ok: boolean } | null;
  host: boolean; screen: "ok" | "wait" | null;
  own?: Own; vote?: number | null;
  pending?: { kind: "p" | "sc"; i: number; name: string }[];
  noThanks?: string[];
};

export type AlbumPerson = { name: string; tint: number; face: number; fate?: string; song?: Song; words?: string[]; moment?: string; photos: Photo[]; ach?: string; wish?: string; thanks: { from: string; text: string }[] };
export type Album = { at: number; people: AlbumPerson[] };

export const POLLS = [
  "מי יגיד השנה הכי הרבה ״אני כבר בדרך״ מתוך הבית?",
  "מי יחזור מהחופשה הבאה כשהחופשה שאחריה כבר מתוכננת?",
  "נתקעתי בשתיים בלילה. למי מתקשרים?",
];
