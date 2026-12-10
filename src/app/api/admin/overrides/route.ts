import { NextResponse } from "next/server";
import { isAuthed } from "@/lib/admin-auth";
import { readOverrides, writeOverrides, readOnly } from "@/lib/overrides-store";

export async function GET() {
  if (!(await isAuthed())) return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  return NextResponse.json({ ok: true, overrides: readOverrides(), readOnly: readOnly() });
}

export async function POST(req: Request) {
  if (!(await isAuthed())) return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });

  let body: { overrides?: unknown };
  try {
    body = (await req.json()) as { overrides?: unknown };
  } catch {
    return NextResponse.json({ ok: false, error: "bad json" }, { status: 400 });
  }

  if (readOnly()) {
    // Production filesystem is read-only — hand back the clean file so the UI can offer a download.
    return NextResponse.json({ ok: false, readOnly: true, error: "Прод доступний лише для читання" }, { status: 409 });
  }

  try {
    const saved = writeOverrides(body.overrides);
    return NextResponse.json({ ok: true, overrides: saved, count: Object.keys(saved).length });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "write failed" }, { status: 500 });
  }
}
