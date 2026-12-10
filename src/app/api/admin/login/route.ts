import { NextResponse } from "next/server";
import { COOKIE, makeToken, passwordOk, cookieOptions } from "@/lib/admin-auth";

/** Simple rate limit — slow down password guessing. */
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 10;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return NextResponse.json({ ok: false, error: "Забагато спроб. Зачекайте кілька хвилин." }, { status: 429 });

  let password = "";
  try {
    password = String(((await req.json()) as { password?: unknown })?.password ?? "");
  } catch {
    return NextResponse.json({ ok: false, error: "bad request" }, { status: 400 });
  }

  if (!passwordOk(password)) return NextResponse.json({ ok: false, error: "Невірний пароль" }, { status: 401 });

  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, makeToken(), cookieOptions);
  return res;
}
