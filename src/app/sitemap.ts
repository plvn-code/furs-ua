import type { MetadataRoute } from "next";
import { liveProducts } from "@/lib/catalog-live";
import { site } from "@/lib/site";
import { INFO } from "@/lib/info";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await liveProducts();
  const pages = ["", "/catalog", "/about"].map((p) => ({ url: `${site.url}${p}` }));
  return [
    ...pages,
    ...Object.keys(INFO).map((s) => ({ url: `${site.url}/info/${s}` })),
    ...products.map((p) => ({ url: `${site.url}/product/${p.slug}` })),
  ];
}
