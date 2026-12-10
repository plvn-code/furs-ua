import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductView } from "./ProductView";
import { Rail } from "@/components/Rail";
import { PRODUCTS, STATUS, categoryName, getProduct, img, related, sizeLine, toCard } from "@/lib/catalog";
import { liveProducts } from "@/lib/catalog-live";

type Params = Promise<{ slug: string }>;

export const revalidate = 120;

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = getProduct((await params).slug, await liveProducts());
  if (!p) return {};
  return {
    title: p.name,
    description: [p.lead, sizeLine(p) ? `Розміри: ${sizeLine(p)}.` : "", `${STATUS[p.status].label}.`].filter(Boolean).join(" ").slice(0, 300),
    openGraph: { title: `${p.name} — FURS_UA`, images: [img(p.photos[0])] },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const products = await liveProducts();
  const p = getProduct((await params).slug, products);
  if (!p) notFound();
  const rel = related(p, 10, products).map(toCard);

  return (
    <>
      <ProductView key={p.slug} product={p} category={categoryName(p.category)} />
      <section className="sec" aria-labelledby="rel-h">
        <div className="wrap sec-head">
          <div>
            <p className="eyebrow">FURS_UA · колекція 2026/27</p>
            <h2 id="rel-h" className="display">
              Вам також сподобається
            </h2>
          </div>
        </div>
        <Rail cards={rel} label="Схожі моделі" />
      </section>
    </>
  );
}
