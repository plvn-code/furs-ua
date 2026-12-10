import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { isAuthed } from "@/lib/admin-auth";
import { canWrite } from "@/lib/overrides-store";

/**
 * Photo upload for the admin editor. The browser already shrank the image (long side ≤ 2000 px, JPEG),
 * so the body stays well under Vercel's 4.5 MB request limit.
 * Prod: Vercel Blob (public, random suffix) → https://<store>.public.blob.vercel-storage.com/photos/…
 * Local dev (no BLOB_READ_WRITE_TOKEN): public/uploads/… (served by `next dev`).
 * The returned URL is only added to the draft — it goes live when the manager presses «Зберегти».
 */
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/webp": "webp", "image/png": "png" };
const MAX = 4 * 1024 * 1024;

export async function POST(req: Request) {
  if (!(await isAuthed())) return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  if (!canWrite()) return NextResponse.json({ ok: false, error: "Збереження недоступне (немає сховища)" }, { status: 409 });

  const type = (req.headers.get("content-type") || "").split(";")[0].trim();
  const ext = TYPES[type];
  if (!ext) return NextResponse.json({ ok: false, error: "Лише JPG, PNG або WEBP" }, { status: 415 });
  const body = Buffer.from(await req.arrayBuffer());
  if (!body.length || body.length > MAX) return NextResponse.json({ ok: false, error: "Файл завеликий (до 4 МБ)" }, { status: 413 });

  const slug = (req.headers.get("x-slug") || "photo").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 60) || "photo";
  const name = `${slug}-${Date.now().toString(36)}.${ext}`;

  try {
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`photos/${name}`, body, { access: "public", addRandomSuffix: true, contentType: type });
      return NextResponse.json({ ok: true, url: blob.url });
    }
    const dir = path.join(process.cwd(), "public", "uploads");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, name), body);
    return NextResponse.json({ ok: true, url: `/uploads/${name}` });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "upload failed" }, { status: 500 });
  }
}
