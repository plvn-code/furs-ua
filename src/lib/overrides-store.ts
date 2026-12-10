import "server-only";
import fs from "node:fs";
import path from "node:path";
import catalog from "@/data/catalog.json";
import { OVERRIDES, type ColorOverride, type Override, type Overrides } from "@/lib/overrides";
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
const HEX = /^#[0-9a-fA-F]{6}$/;

type BaseColor = { name: string; hex: string; photos: string[] };
type BaseProduct = {
  slug: string;
  name: string;
  lead: string;
  price: string | null;
  was: string | null;
  status: Status;
  isNew: boolean;
  sizes: string[];
  details: string[];
  colors: BaseColor[];
  category: string;
  photos: string[];
};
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
const eqArr = (a: unknown[], b: unknown[]) => JSON.stringify(a) === JSON.stringify(b);

function cleanList(v: unknown, max: number, len: number): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((x) => clampStr(x, len)).filter(Boolean).slice(0, max);
}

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
    if ("sizes" in o) {
      const sizes = cleanList(o.sizes, 16, 40);
      if (!eqArr(sizes, base.sizes)) e.sizes = sizes;
    }
    if ("details" in o) {
      const details = cleanList(o.details, 24, 160);
      if (details.length && !eqArr(details, base.details)) e.details = details;
    }
    if ("colors" in o && Array.isArray(o.colors)) {
      const colors: ColorOverride[] = base.colors.map((c, i) => {
        const oc = (o.colors as Record<string, unknown>[])[i] ?? {};
        const name = clampStr(oc.name, 40) || c.name;
        const hex = HEX.test(String(oc.hex)) ? String(oc.hex).toLowerCase() : c.hex;
        return { name, hex };
      });
      const baseColors = base.colors.map((c) => ({ name: c.name, hex: c.hex }));
      if (!eqArr(colors, baseColors)) e.colors = colors;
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
  return BASE.map((p) => {
    const o = ov[p.slug] ?? {};
    const photo = p.photos?.[0] ?? p.colors?.[0]?.photos?.[0] ?? null;
    return {
      slug: p.slug,
      category: p.category,
      photo,
      base: {
        name: p.name,
        lead: p.lead,
        price: p.price,
        was: p.was,
        status: p.status,
        isNew: p.isNew,
        sizes: p.sizes,
        details: p.details,
        colors: p.colors.map((c) => ({ name: c.name, hex: c.hex, photo: c.photos?.[0] ?? null })),
      },
      override: o,
    };
  });
}

export type EditorRow = ReturnType<typeof editorRows>[number];
