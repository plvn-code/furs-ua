import { NextResponse } from "next/server";
import { getProduct } from "@/lib/catalog";
import { liveProducts } from "@/lib/catalog-live";
import { tgConfigured, notifyManagers } from "@/lib/telegram";
import { CONTACT, DELIVERY } from "@/lib/order";

/**
 * Dress requests → the brand's Telegram (bot TELEGRAM_BOT_TOKEN → chat TELEGRAM_CHAT_ID).
 * Without the bot the request text is returned with `direct: true` and the customer sends it to
 * FURS_UA in Instagram Direct (that is how they take orders today) — no request is lost silently.
 * Lines are matched by product slug; the catalogue price (if any) is quoted, the manager confirms the current one.
 */

const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 6;
}

const str = (v: unknown, n = 120) => String(v ?? "").trim().slice(0, n);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return NextResponse.json({ ok: false, error: "Забагато спроб. Спробуйте за кілька хвилин." }, { status: 429 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "bad json" }, { status: 400 });
  }
  if (str(body.website)) return NextResponse.json({ ok: true, id: "FU-0" }); // honeypot

  const c = (body.customer ?? {}) as Record<string, unknown>;
  const name = str(c.name, 80);
  const phone = str(c.phone, 24);
  const phoneDigits = phone.replace(/\D/g, "");
  const messenger = str(c.messenger, 60).replace(/^@/, "");
  const city = str(c.city, 80);
  const address = str(c.address, 200);
  const comment = str(c.comment, 600);
  const measures = str(c.measures, 160);
  const delivery = DELIVERY.find((d) => d.id === str(body.delivery));
  const contact = CONTACT.find((x) => x.id === str(body.contact)) ?? CONTACT[0];

  const products = await liveProducts();
  const raw = Array.isArray(body.lines) ? body.lines.slice(0, 30) : [];
  const lines = raw
    .map((l: Record<string, unknown>) => {
      const p = getProduct(str(l.slug, 80), products);
      if (!p) return null;
      const size = p.sizes.includes(str(l.size, 20)) ? str(l.size, 20) : "";
      const color = p.colors.find((c) => c.name === str(l.color, 40))?.name ?? "";
      const qty = Math.min(9, Math.max(1, Math.floor(Number(l.qty)) || 1));
      return { p, size, color, qty };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const errors: string[] = [];
  if (name.length < 2) errors.push("імʼя");
  if (phoneDigits.length < 9 || phoneDigits.length > 15) errors.push("телефон");
  if (!delivery || (!delivery.showroom && (city.length < 2 || address.length < 1))) errors.push("доставка");
  if (lines.length === 0) errors.push("товари");
  if (errors.length) return NextResponse.json({ ok: false, error: `Перевірте: ${errors.join(", ")}` }, { status: 422 });

  const id = `FU-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const where = delivery!.showroom ? "час примірки узгодити" : [city, address].filter(Boolean).join(", ");

  // plain text — goes to Telegram (escaped) or is pasted by the customer into Instagram Direct
  const plain = [
    `Запит ${id} з сайту FURS_UA`,
    "",
    ...lines.map((l) => `• ${l.p.name}${l.color ? `, ${l.color}` : ""}, розмір ${l.size || "— підберіть мені"}, ${l.qty} шт${l.p.price ? ` — ${l.p.price}` : ""}`),
    "",
    `Разом: ${count} шт — прошу підтвердити наявність і назвати вартість`,
    "",
    `Імʼя: ${name}`,
    `Телефон: ${phone}`,
    messenger ? `${contact.label}: ${messenger}` : `Звʼязок: ${contact.label}`,
    `Отримання: ${delivery!.label} — ${where}`,
    measures ? `Параметри: ${measures}` : null,
    comment ? `Коментар: ${comment}` : null,
  ]
    .filter((x) => x !== null)
    .join("\n");

  if (!tgConfigured()) return NextResponse.json({ ok: true, direct: true, id, count, text: plain });

  const html = [`✨ <b>Новий запит ${id}</b>`, "", esc(plain.split("\n").slice(2).join("\n")), "", "Підтвердіть наявність, розмір і вартість."].join("\n");
  const tgUser = contact.id === "telegram" && /^[A-Za-z0-9_]{4,32}$/.test(messenger) ? messenger : "";
  try {
    await notifyManagers(html, {
      parse_mode: "HTML",
      disable_web_page_preview: true,
      ...(tgUser ? { reply_markup: { inline_keyboard: [[{ text: `Написати @${tgUser}`, url: `https://t.me/${tgUser}` }]] } } : {}),
    });
  } catch (e) {
    console.error("[orders] telegram failed", e);
    return NextResponse.json({ ok: true, direct: true, id, count, text: plain });
  }
  return NextResponse.json({ ok: true, id, count });
}
