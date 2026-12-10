import type { Product, Status, Color } from "@/lib/catalog";
import bundled from "@/data/overrides.json";

/**
 * Merchandising overrides — edited in the admin panel (/admin), stored in src/data/overrides.json,
 * applied on top of the generated catalogue (scripts/build.py owns the base catalog.json, so the
 * build pipeline never clobbers these hand edits). Only the fields the manager changes are stored
 * (sparse), so the file stays a clean, reviewable diff.
 *
 * This module is pure and client-safe (no fs). The admin API reads/writes the file through
 * `src/lib/overrides-store.ts` (server-only).
 */
export interface ColorOverride {
  name: string;
  hex: string;
  /** the shade's photos in display order — catalogue photo ids («g5947») or uploaded image URLs; absent = base photos */
  photos?: string[];
}

export interface Override {
  /** price as the brand writes it («7 350 €»); null — show «Ціна за запитом» */
  price?: string | null;
  /** crossed-out old price */
  was?: string | null;
  status?: Status;
  isNew?: boolean;
  /** true — hide the model from the whole site */
  hidden?: boolean;
  /** sort weight, higher floats earlier (default 0) */
  weight?: number;
  name?: string;
  lead?: string;
  /** replaces the sizes list («XS · S · M»); [] — «за мірками» */
  sizes?: string[];
  /** replaces the characteristics list */
  details?: string[];
  /** name/hex (+ optional photo list) per colour, merged positionally onto the base colours */
  colors?: ColorOverride[];
}

export type Overrides = Record<string, Override>;

export const OVERRIDES = bundled as Overrides;

function mergeColors(base: Color[], ov: ColorOverride[]): Color[] {
  const merged = base.map((c, i) =>
    ov[i] ? { ...c, name: ov[i].name ?? c.name, hex: ov[i].hex ?? c.hex, photos: Array.isArray(ov[i].photos) ? ov[i].photos! : c.photos } : c,
  );
  // a model must keep at least one photo — if every shade was emptied, fall back to the base photos
  return merged.some((c) => c.photos.length) ? merged : base;
}

/** Apply a slug's override to a product. Returns the same object when there is nothing to change. */
export function applyOverride(p: Product, overrides: Overrides = OVERRIDES): Product {
  const o = overrides[p.slug];
  if (!o) return p;
  return {
    ...p,
    ...(o.price !== undefined ? { price: o.price } : {}),
    ...(o.was !== undefined ? { was: o.was } : {}),
    ...(o.status !== undefined ? { status: o.status } : {}),
    ...(o.isNew !== undefined ? { isNew: o.isNew } : {}),
    ...(o.name ? { name: o.name } : {}),
    ...(o.lead ? { lead: o.lead } : {}),
    ...(o.sizes ? { sizes: o.sizes } : {}),
    ...(o.details ? { details: o.details } : {}),
    ...(o.colors ? (() => { const colors = mergeColors(p.colors, o.colors); return { colors, photos: colors.flatMap((c) => c.photos) }; })() : {}),
    weight: o.weight ?? 0,
  };
}

export const isHidden = (slug: string, overrides: Overrides = OVERRIDES) => Boolean(overrides[slug]?.hidden);
