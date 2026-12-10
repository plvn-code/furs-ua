import type { Metadata } from "next";
import { WishlistGrid } from "./WishlistGrid";
import { toCard } from "@/lib/catalog";
import { liveProducts } from "@/lib/catalog-live";

export const metadata: Metadata = { title: "Обране" };
export const revalidate = 120;

export default async function WishlistPage() {
  const products = await liveProducts();
  return (
    <div className="wrap page">
      <header className="page-head">
        <p className="eyebrow">FURS_UA</p>
        <h1 className="display display-xl">Обране</h1>
      </header>
      <WishlistGrid cards={products.map(toCard)} />
    </div>
  );
}
