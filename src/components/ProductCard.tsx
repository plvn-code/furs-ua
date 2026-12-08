"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { colorsWord, img, type Card } from "@/lib/catalog";
import { PRICE_SIGN } from "@/lib/format";
import { useStore } from "@/lib/store";
import { IconHeart } from "./Icons";

const MAX_DOTS = 6;
const BADGE = { new: "Новинка", one: "Єдиний екземпляр", order: "Під замовлення" } as const;

export function ProductCard({ card, priority = false, sizes = "(max-width: 760px) 50vw, 25vw" }: { card: Card; priority?: boolean; sizes?: string }) {
  const { wishlist, toggleWish, ready } = useStore();
  const [peek, setPeek] = useState<string | null>(null);
  const href = `/product/${card.slug}`;
  const wished = ready && wishlist.includes(card.slug);
  const dots = card.colors.slice(0, MAX_DOTS);

  return (
    <article className="card">
      <Link href={href} className="card-media" aria-label={card.name}>
        <Image src={img(card.photos[0])} alt={card.name} fill sizes={sizes} priority={priority} className="card-img" />
        {card.photos[1] && <Image src={img(card.photos[1])} alt="" fill sizes={sizes} className="card-img card-img-2" aria-hidden />}
        {peek && <Image key={peek} src={img(peek)} alt="" fill sizes={sizes} className="card-img card-img-peek" aria-hidden />}
        {card.badge && (
          <span className="card-tags">
            <span className={`card-badge is-${card.badge}`}>{BADGE[card.badge]}</span>
          </span>
        )}
        {card.sizes && (
          <span className="card-sizes" aria-hidden>
            <i>{card.sizes === "One size" ? "One size" : `Розміри ${card.sizes}`}</i>
          </span>
        )}
      </Link>
      <button className={`card-wish${wished ? " is-on" : ""}`} aria-label={wished ? "Прибрати з обраного" : "Додати в обране"} aria-pressed={wished} onClick={() => toggleWish(card.slug)}>
        <IconHeart filled={wished} />
      </button>
      <div className="card-body">
        <span className="card-fur">{card.fur}</span>
        <Link href={href} className="card-name">
          {card.name}
        </Link>
        <div className="card-meta">
          <span className={`card-price${card.price ? " has-price" : ""}`}>
            {card.was && <s>{card.was}</s>}
            {card.price ?? PRICE_SIGN}
          </span>
          {card.colors.length > 1 && (
            <span className="card-dots" onPointerLeave={() => setPeek(null)} aria-label={`${card.colors.length} ${colorsWord(card.colors.length)}`}>
              {dots.map((c) => (
                <i key={c.name} title={c.name} style={{ "--c": c.hex } as React.CSSProperties} onPointerEnter={() => c.photo && setPeek(c.photo)} />
              ))}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
