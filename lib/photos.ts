import { get, put, del } from "@vercel/blob";
import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import { ApiError } from "./store";

const hasBlob = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
const DIR = ".data/photos";
export type FileRef = { url: string; access: "private" | "public" | "local" | "demo"; w: number; h: number; code: string; slot: number };

export async function savePhoto(id: string, data: Buffer): Promise<Pick<FileRef, "url" | "access">> {
  if (!hasBlob()) {
    if (process.env.VERCEL) throw new ApiError(503, "עוד לא חובר אחסון תמונות. ב-Vercel: Storage, ואז Blob.");
    await mkdir(DIR, { recursive: true });
    await writeFile(`${DIR}/${id}`, data);
    return { url: id, access: "local" };
  }
  const opts = { contentType: "image/jpeg", ttlDays: 30, allowOverwrite: true, addRandomSuffix: false } as const;
  try {
    const b = await put(`photos/${id}.jpg`, data, { ...opts, access: "private" });
    return { url: b.url, access: "private" };
  } catch (e) {
    // אם האחסון נפתח בטעות כציבורי: הכתובת עדיין אקראית ולא יוצאת מהשרת
    if (!/access|private|public/i.test(String(e))) throw e;
    const b = await put(`photos/${id}.jpg`, data, { ...opts, access: "public" });
    return { url: b.url, access: "public" };
  }
}

export async function loadPhoto(f: FileRef): Promise<BodyInit | null> {
  if (f.access === "demo") return null;
  if (f.access === "local") return new Uint8Array(await readFile(`${DIR}/${f.url}`));
  const r = await get(f.url, { access: f.access });
  return r?.stream ?? null;
}

export async function dropPhoto(f: FileRef) {
  if (f.access === "local") await unlink(`${DIR}/${f.url}`).catch(() => {});
  else await del(f.url).catch(() => {});
}

/** בודק שזה באמת JPEG, מסיר כל נתון נלווה (מיקום, מכשיר, תאריך) ומחזיר מידות */
export function cleanJpeg(b: Buffer): { data: Buffer; w: number; h: number } | null {
  if (b.length < 100 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  const out: Buffer[] = [b.subarray(0, 2)];
  let i = 2, w = 0, h = 0;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return null;
    const m = b[i + 1];
    if (m === 0xff) { i++; continue; }
    if (m === 0xda) { out.push(b.subarray(i)); return w && h ? { data: Buffer.concat(out), w, h } : null; }
    const len = b.readUInt16BE(i + 2);
    if (len < 2 || i + 2 + len > b.length) return null;
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) {
      if (len < 9) return null;
      h = b.readUInt16BE(i + 5); w = b.readUInt16BE(i + 7);
    }
    // APP1..APP15 והערות נזרקים. APP14 נשאר כי הוא קובע צבע.
    if (!((m >= 0xe1 && m <= 0xef && m !== 0xee) || m === 0xfe)) out.push(b.subarray(i, i + 2 + len));
    i += 2 + len;
  }
  return null;
}
