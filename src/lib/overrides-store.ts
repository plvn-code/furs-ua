import "server-only";
import fs from "node:fs";
import path from "node:path";
import { unstable_cache } from "next/cache";
import { put, list } from "@vercel/blob";
import catalog from "@/data/catalog.json";
import { OVERRIDES, type ColorOverride, type Override, type Overrides } from "@/lib/overrides";
import type { Status } from "@/lib/catalog";

/**
 * Storage for the admin overrides.
 *
 * - Production (Vercel): Vercel Blob — writable from the live site, so the manager edits from any
 *   device and the change goes live (pages read the Blob through a tagged cache; saving revalidates it).
 * - Local dev (no BLOB_READ_WRITE_TOKEN): the file src/data/overrides.json, reflected on refresh.
 *
 * The bundled src/data/overrides.json is the build-time fallback baked into `catalog.ts`.
 */

export const OVERRIDES_TAG = "overrides";
const BLOB_PATH = "overrides.json";
const FILE = path.join(process.cwd(), "src", "data", "overrides.json");
const STATUSES: Status[] = ["in", "one", "order"];
const HEX = /^#[0-9a-fA-F]{6}$/;
const MAX_PHOTOS = 30;

const hasBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
/** Blob is always writable; otherwise only a non-Vercel (local) filesystem is. */
export const canWrite = () => hasBlob() || !process.env.VERCEL;
export const backend = (): "blob" | "file" => (hasBlob() ? "blob" : "file");

type BaseColor = { name: string; hex: string; photos: string[] };
type BaseProduct = {
  slug: string; name: string; lead: string; price: string | null; was: string | null;
  status: Status; isNew: boolean; sizes: string[]; details: string[]; colors: BaseColor[];
  category: string; photos: string[];
};
const BASE = (catalog as { products: BaseProduct[] }).products;
const BASE_BY_SLUG = new Map(BASE.map((p) => [p.slug, p]));
/** every catalogue photo id — a shade may reuse any of them (e.g. move a photo between shades) */
const BASE_PHOTOS = new Set(BASE.flatMap((p) => p.photos));
/** an uploaded photo: a Vercel Blob URL (prod) or /uploads/… (local dev) */
export const isUploadedPhoto = (x: string) => /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/photos\/[\w./-]+$/i.test(x) || /^\/uploads\/[\w.-]+$/.test(x);
const validPhoto = (x: string) => BASE_PHOTOS.has(x) || isUploadedPhoto(x);

// ---- raw read (fresh, uncached) ----
async function readBlob(): Promise<Overrides> {
  try {
    const { blobs } = await list({ prefix: BLOB_PATH });
    const b = blobs.find((x) => x.pathname === BLOB_PATH) ?? blobs[0];
    if (!b) return {};
    const res = await fetch(b.url, { cache: "no-store" });
    return res.ok ? ((await res.json()) as Overrides) : {};
  } catch {
    return {};
  }
}

function readFile(): Overrides {
  try {
    return JSON.parse(fs.readFileSync(FILE, "utf8")) as Overrides;
  } catch {
    return OVERRIDES;
  }
}

/** Fresh current overrides — for the admin editor. */
export async function readOverridesFresh(): Promise<Overrides> {
  return hasBlob() ? readBlob() : readFile();
}

// ---- cached read (for the public site) ----
const cachedBlob = unstable_cache(async () => readBlob(), ["fu-overrides"], { tags: [OVERRIDES_TAG], revalidate: 120 });

/** Overrides for the public site — cached + tagged, busted on save (Blob); fresh file locally. */
export async function getOverridesCached(): Promise<Overrides> {
  return hasBlob() ? cachedBlob() : readFile();
}

// ---- validation / write ----
const clampStr = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
const eqArr = (a: unknown[], b: unknown[]) => JSON.stringify(a) === JSON.stringify(b);
function cleanList(v: unknown, max: number, len: number): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((x) => clampStr(x, len)).filter(Boolean).slice(0, max);
}

/** Keep only real deltas vs the base product, so the stored file stays a clean, minimal diff. */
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
        const out: ColorOverride = { name, hex };
        if (Array.isArray(oc.photos)) {
          const photos = [...new Set(oc.photos.map((x) => String(x)).filter(validPhoto))].slice(0, MAX_PHOTOS);
          if (!eqArr(photos, c.photos)) out.photos = photos;
        }
        return out;
      });
      const changed = colors.some((c, i) => c.name !== base.colors[i].name || c.hex !== base.colors[i].hex || c.photos);
      if (changed) e.colors = colors;
    }

    if (Object.keys(e).length) out[slug] = e;
  }
  return out;
}

/** Validate + persist (Blob or file). Returns the saved overrides. */
export async function writeOverrides(raw: unknown): Promise<Overrides> {
  if (!canWrite()) throw new Error("read-only");
  const clean = sanitize(raw);
  const ordered: Overrides = {};
  for (const slug of Object.keys(clean).sort()) ordered[slug] = clean[slug];
  const json = JSON.stringify(ordered, null, 2) + "\n";
  if (hasBlob()) {
    await put(BLOB_PATH, json, { access: "public", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json" });
  } else {
    fs.writeFileSync(FILE, json, "utf8");
  }
  return ordered;
}

/** Flat rows for the editor: every base product + its current (fresh) override values. */
export async function editorRows() {
  const ov = await readOverridesFresh();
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
        colors: p.colors.map((c) => ({ name: c.name, hex: c.hex, photo: c.photos?.[0] ?? null, photos: c.photos ?? [] })),
      },
      override: o,
    };
  });
}

export type EditorRow = Awaited<ReturnType<typeof editorRows>>[number];
