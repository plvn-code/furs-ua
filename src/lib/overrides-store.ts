import "server-only";
import fs from "node:fs";
import path from "node:path";
import catalog from "@/data/catalog.json";
import { OVERRIDES, type Override, type Overrides } from "@/lib/overrides";
import type { Status } from "@/lib/catalog";

/**
 * Server-only read/write for src/data/overrides.json.
 *
 * On Vercel the filesystem is read-only, so saving only works when the panel runs locally
 * (`npm run dev`) — the manager edits, saves, then the developer commits overrides.json and
 * redeploys (CLI). `readOnly()` tells the UI to offer a download + deploy instructions instead.
 */

const FILE = path.join(process.cwd(), "src", "data", "overrides.json");
const STATUSES: Status[] = ["in", "one", "order"];

type BaseProduct = { slug: string; name: string; lead: string; price: string | null; was: string | null; status: Status; isNew: boolean };
const BASE = (catalog as { products: BaseProduct[] }).products;
const BASE_BY_SLUG = new Map(BASE.map((p) => [p.slug, p]));

export const readOnly = () => Boolean(process.env.VERCEL);

/** Current overrides — the file on disk when readable (live locally), else the bundled copy. */
export function readOverrides(): Overrides {
  try {
    return JSON.parse(fs.readFileSync(FILE, "utf8")) as Overrides;
  } catch {
    return OVERRIDES;
  }
}

const clampStr = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);

/** Keep only real deltas vs the base product, so the file stays a clean, minimal diff. */
export function sanitize(raw: unknown): Overrides {
  const out: Overrides = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [slug, value] of Object.entries(raw as Record<string, unknown>)) {
    const base = BASE_BY_SLUG.get(slug);
    if (!base || !value || typeof value !== "object") continue;
    const o = value as Record<string, unknown>;
    const e: Override = {};

    if ("price" in o) {
      const price = o.price == null || o.price === "" ? null : clampStr(o.price, 40);
      if (price !== base.price) e.price = price;
    }
    if ("was" in o) {
      const was = o.was == null || o.was === "" ? null : clampStr(o.was, 40);
      if (was !== base.was) e.was = was;
    }
    if ("status" in o && STATUSES.includes(o.status as Status) && o.status !== base.status) e.status = o.status as Status;
    if ("isNew" in o && Boolean(o.isNew) !== base.isNew) e.isNew = Boolean(o.isNew);
    if ("hidden" in o && Boolean(o.hidden)) e.hidden = true;
    if ("weight" in o && Number.isFinite(Number(o.weight))) {
      const weight = Math.max(-999, Math.min(999, Math.round(Number(o.weight))));
      if (weight !== 0) e.weight = weight;
    }
    if ("name" in o) {
      const name = clampStr(o.name, 120);
      if (name && name !== base.name) e.name = name;
    }
    if ("lead" in o) {
      const lead = clampStr(o.lead, 800);
      if (lead && lead !== base.lead) e.lead = lead;
    }

    if (Object.keys(e).length) out[slug] = e;
  }
  return out;
}

/** Validate + write. Throws on a read-only filesystem. */
export function writeOverrides(raw: unknown): Overrides {
  if (readOnly()) throw new Error("read-only");
  const clean = sanitize(raw);
  const ordered: Overrides = {};
  for (const slug of Object.keys(clean).sort()) ordered[slug] = clean[slug];
  fs.writeFileSync(FILE, JSON.stringify(ordered, null, 2) + "\n", "utf8");
  return ordered;
}

/** Flat rows for the editor: every base product + its current override values. */
export function editorRows() {
  const ov = readOverrides();
  return (catalog as { products: (BaseProduct & { category: string; photos: string[]; colors: { photos: string[] }[] })[] }).products.map((p) => {
    const o = ov[p.slug] ?? {};
    const photo = p.photos?.[0] ?? p.colors?.[0]?.photos?.[0] ?? null;
    return {
      slug: p.slug,
      category: p.category,
      photo,
      base: { name: p.name, lead: p.lead, price: p.price, was: p.was, status: p.status, isNew: p.isNew },
      override: o,
    };
  });
}
