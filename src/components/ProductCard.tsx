"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { colorsWord, img, type Card } from "@/lib/catalog";
import { PRICE_SIGN } from "@/lib/format";
import { useStore } from "@/lib/store";
import { IconChevron, IconHeart } from "./Icons";

const MAX_DOTS = 6;
const MAX_THUMBS = 5;
const BADGE = { new: "Новинка", one: "Єдиний екземпляр", order: "Під замовлення" } as const;

/** catalogue card — the photo area is a mini-gallery: swipe on phones, arrows on hover with a mouse */
export function ProductCard({ card, priority = false, sizes = "(max-width: 760px) 50vw, 25vw" }: { card: Card; priority?: boolean; sizes?: string }) {
  const { wishlist, toggleWish, ready } = useStore();
  const [peek, setPeek] = useState<string | null>(null);
  const [armed, setArmed] = useState(false); // load the rest of the photos only after the first touch / hover
  const [slide, setSlide] = useState(0);
  const track = useRef<HTMLAnchorElement>(null);
  const href = `/product/${card.slug}`;
  const wished = ready && wishlist.includes(card.slug);
  const dots = card.colors.slice(0, MAX_DOTS);
  const total = card.photos.length;
  const shots = armed ? card.photos : card.photos.slice(0, 1);
  const arm = () => setArmed(true);

  const [want, setWant] = useState<number | null>(null);
  // scroll once the wanted slide is rendered (the rest of the photos mount on first use)
  useEffect(() => {
    const el = track.current;
    if (want === null || !el || el.children.length <= want) return;
    el.scrollTo({ left: want * el.clientWidth, behavior: "smooth" });
    setWant(null);
  }, [want, armed]);
  const show = (i: number) => {
    setArmed(true);
    setSlide(i);
    setWant(i);
  };
  const go = (dir: number) => show((slide + dir + total) % total);
  const onScroll = () => {
    const el = track.current;
    if (el) setSlide(Math.round(el.scrollLeft / el.clientWidth));
  };

  return (
    <article className="card">
      <div className="card-media" onPointerEnter={arm} onTouchStart={arm} onFocus={arm}>
        <Link href={href} className="card-track" ref={track} onScroll={onScroll} aria-label={card.name} draggable={false}>
          {shots.map((id, i) => (
            <span key={id} className="card-shot">
              <Image src={img(id)} alt={i === 0 ? card.name : ""} fill sizes={sizes} priority={priority && i === 0} className="card-img" draggable={false} />
            </span>
          ))}
        </Link>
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
        {total > 1 && (
          <>
            <button type="button" className="card-arrow is-prev" aria-label="Попереднє фото" onClick={() => go(-1)}>
              <IconChevron left />
            </button>
            <button type="button" className="card-arrow is-next" aria-label="Наступне фото" onClick={() => go(1)}>
              <IconChevron />
            </button>
            <span className="card-pips" aria-hidden>
              {card.photos.map((id, i) => (
                <i key={id} className={i === slide ? "is-on" : ""} />
              ))}
            </span>
          </>
        )}
      </div>
      {total > 1 && (
        <div className="card-thumbs" role="group" aria-label="Фото моделі">
          {card.photos.slice(0, MAX_THUMBS).map((id, i) => (
            <button
              key={id}
              type="button"
              className={`card-thumb${i === slide ? " is-on" : ""}`}
              aria-label={`Фото ${i + 1} з ${total}`}
              aria-pressed={i === slide}
              onClick={() => show(i)}
              onPointerEnter={(e) => e.pointerType === "mouse" && show(i)}
            >
              <Image src={img(id)} alt="" fill sizes="64px" className="card-thumb-img" />
              {i === MAX_THUMBS - 1 && total > MAX_THUMBS && <span className="card-thumb-more">+{total - MAX_THUMBS + 1}</span>}
            </button>
          ))}
        </div>
      )}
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
