import "server-only";
import { PRODUCTS_RAW, type Product } from "@/lib/catalog";
import { applyOverride, isHidden } from "@/lib/overrides";
import { getOverridesCached } from "@/lib/overrides-store";

/**
 * The live catalogue — the base merged with the admin overrides stored in Vercel Blob (prod)
 * or the local file (dev). Server-only; pages await this so manager edits show on the site.
 * Pair with `export const revalidate` on the page; saving the panel busts the cache tag.
 */
export async function liveProducts(): Promise<Product[]> {
  const ov = await getOverridesCached();
  return PRODUCTS_RAW.map((p) => applyOverride(p, ov)).filter((p) => !isHidden(p.slug, ov));
}
