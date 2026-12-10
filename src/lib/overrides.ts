import type { Product, Status } from "@/lib/catalog";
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
}

export type Overrides = Record<string, Override>;

export const OVERRIDES = bundled as Overrides;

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
    weight: o.weight ?? 0,
  };
}

export const isHidden = (slug: string, overrides: Overrides = OVERRIDES) => Boolean(overrides[slug]?.hidden);
