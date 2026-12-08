"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { STATUS, colorsWord, img, postUrl, type Product } from "@/lib/catalog";
import { PRICE_LIVE, PRICE_NOTE, PRICE_SIGN } from "@/lib/format";
import { HELP_SIZE } from "@/lib/order";
import { mainShowroom, site } from "@/lib/site";
import { useStore } from "@/lib/store";
import { IconCheck, IconChevron, IconClose, IconDirect, IconHeart, IconInstagram, IconPhone, IconRuler } from "@/components/Icons";

export function ProductView({ product: p, category }: { product: Product; category: string }) {
  const { add, wishlist, toggleWish, ready } = useStore();
  const fixed = p.sizes.length === 1;
  const sizeOptions = p.sizes.length ? (fixed ? p.sizes : [...p.sizes, HELP_SIZE]) : [HELP_SIZE];
  const [size, setSize] = useState<string | null>(fixed ? p.sizes[0] : p.sizes.length ? null : HELP_SIZE);
  const [color, setColor] = useState<string>(p.colors.find((c) => c.photos.length)?.name ?? p.colors[0].name);
  const [warn, setWarn] = useState(false);
  const [slide, setSlide] = useState(0);
  const [zoom, setZoom] = useState<number | null>(null);
  const [zoomSlide, setZoomSlide] = useState(0);
  const [showBar, setShowBar] = useState(false);
  const [added, setAdded] = useState(false);
  const gallery = useRef<HTMLDivElement>(null);
  const buyRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<HTMLDivElement>(null);
  const current = p.colors.find((c) => c.name === color)!;
  const photos = current.photos.length ? current.photos : p.colors.find((c) => c.photos.length)!.photos;
  const wished = ready && wishlist.includes(p.slug);
  const realSize = size && size !== HELP_SIZE ? size : null;

  const pickColor = (name: string) => {
    setColor(name);
    setSlide(0);
    gallery.current?.scrollTo({ left: 0, top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    const el = buyRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("is-locked", zoom !== null);
    if (zoom === null) return;
    const el = zoomRef.current;
    if (el) el.scrollLeft = zoom * el.clientWidth;
    setZoomSlide(zoom);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setZoom(null);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [zoom]);

  // ← / → flip the open viewer, otherwise the gallery
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      const dir = e.key === "ArrowLeft" ? -1 : 1;
      if (zoom !== null) zoomGo(dir);
      else go(dir);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  /** width of one slide incl. the gap (2 slides per view on desktop, 1 on phones) */
  const step = (el: HTMLElement) => {
    const a = el.children[0] as HTMLElement | undefined;
    const b = el.children[1] as HTMLElement | undefined;
    return a ? (b ? b.offsetLeft - a.offsetLeft : a.offsetWidth) : el.clientWidth;
  };
  const perView = (el: HTMLElement) => Math.max(1, Math.round(el.clientWidth / step(el)));
  const onScroll = () => {
    const el = gallery.current;
    if (!el) return;
    setSlide(Math.round(el.scrollLeft / step(el)));
  };
  const last = () => {
    const el = gallery.current;
    return el ? Math.max(0, photos.length - perView(el)) : photos.length - 1;
  };
  const show = (i: number) => {
    const el = gallery.current;
    if (!el) return;
    setSlide(i);
    el.scrollTo({ left: Math.min(i, last()) * step(el), behavior: "smooth" });
  };
  const go = (dir: number) => {
    const el = gallery.current;
    if (!el) return;
    const max = last();
    const next = slide + dir > max ? 0 : slide + dir < 0 ? max : slide + dir; // loops round
    el.scrollTo({ left: next * step(el), behavior: "smooth" });
  };
  const onZoomScroll = () => {
    const el = zoomRef.current;
    if (el) setZoomSlide(Math.round(el.scrollLeft / el.clientWidth));
  };
  const zoomGo = (dir: number) => {
    const el = zoomRef.current;
    if (!el) return;
    const next = (zoomSlide + dir + photos.length) % photos.length;
    el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
  };

  const buy = () => {
    if (!size) {
      setWarn(true);
      document.getElementById("opts")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    add({ slug: p.slug, name: p.name, size: realSize ?? "", color, photo: photos[0], price: p.price ?? undefined });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2200);
  };

  return (
    <div className="pdp">
      <div className="pdp-gallery">
        <div className="pdp-stage">
        <div key={color} className={`pdp-track${photos.length === 1 ? " is-single" : ""}`} ref={gallery} onScroll={onScroll} aria-label={`Фото: ${p.name}`}>
          {photos.map((id, i) => (
            <button key={id} className="pdp-shot" onClick={() => setZoom(i)} aria-label={`Збільшити фото ${i + 1}`}>
              <Image src={img(id)} alt={i === 0 ? p.name : ""} fill priority={i === 0} sizes="(max-width: 960px) 100vw, 30vw" quality={85} className="pdp-img" />
            </button>
          ))}
        </div>
        {photos.length > 1 && (
          <>
            <button type="button" className="pdp-arrow is-prev" aria-label="Попереднє фото" onClick={() => go(-1)}>
              <IconChevron left />
            </button>
            <button type="button" className="pdp-arrow is-next" aria-label="Наступне фото" onClick={() => go(1)}>
              <IconChevron />
            </button>
            <div className="pdp-dots" aria-hidden>
              {photos.map((id, i) => (
                <i key={id} className={i === slide ? "is-on" : ""} />
              ))}
            </div>
            <span className="pdp-count" aria-hidden>
              {slide + 1} / {photos.length}
            </span>
          </>
        )}
        </div>
        {photos.length > 1 && (
          <div className="pdp-thumbs" role="group" aria-label="Усі фото моделі">
            {photos.map((id, i) => (
              <button key={id} type="button" className={`pdp-thumb${i === slide ? " is-on" : ""}`} aria-label={`Фото ${i + 1} з ${photos.length}`} aria-pressed={i === slide} onClick={() => show(i)}>
                <Image src={img(id)} alt="" fill sizes="96px" className="pdp-thumb-img" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="pdp-info">
        <div className="pdp-sticky">
          <nav className="crumbs" aria-label="Навігація">
            <Link href="/catalog">Каталог</Link>
            <span>/</span>
            <Link href={`/catalog?c=${p.category}`}>{category}</Link>
          </nav>
          <p className="pdp-tags">
            {p.isNew && <span className="pdp-badge">Новинка</span>}
            <span className={`pdp-status is-${p.status}`}>{STATUS[p.status].label}</span>
          </p>
          <h1 className="pdp-name">{p.name}</h1>
          <p className={`pdp-price${p.price ? " has-price" : ""}`}>
            {p.was && <s>{p.was}</s>}
            {p.price ?? PRICE_SIGN}
            <span className="pdp-pnote">{p.price ? PRICE_LIVE : PRICE_NOTE}</span>
          </p>
          <p className="pdp-lead">{p.lead}</p>

          <div id="opts">
            <div className="pdp-opt">
              <p className="pdp-label">
                Відтінок: <b>{color}</b>
                <span className="pdp-cnt">
                  {p.colors.length > 1 ? `${p.colors.length} ${colorsWord(p.colors.length)} на вибір` : ""}
                </span>
              </p>
              <div className="swatches" role="radiogroup" aria-label="Відтінок">
                {p.colors.map((c) => (
                  <button key={c.name} role="radio" aria-checked={color === c.name} aria-label={c.name} title={c.name} className={`swatch${color === c.name ? " is-on" : ""}`} onClick={() => pickColor(c.name)} style={{ "--c": c.hex } as React.CSSProperties}>
                    <i />
                  </button>
                ))}
              </div>
              {!current.photos.length && <p className="pdp-note">Фото цього відтінку надішлемо в Direct.</p>}
            </div>

            <div className="pdp-opt">
              <p className="pdp-label">
                Розмір {warn && !size && <span className="warn">— оберіть розмір</span>}
                <Link href="/info/atelier" className="pdp-guide">
                  <IconRuler /> Пошив за мірками
                </Link>
              </p>
              {(
                <div className="pdp-sizes" role="radiogroup" aria-label="Розмір">
                  {sizeOptions.map((s) => (
                    <button key={s} role="radio" aria-checked={size === s} className={`size${size === s ? " is-on" : ""}${s === HELP_SIZE ? " is-help" : ""}`} onClick={() => (setSize(s), setWarn(false))}>
                      {s}
                    </button>
                  ))}
                </div>
              )}
              <p className="pdp-note">
                {p.status === "order"
                  ? "Пошиємо за вашими мірками — терміни й вартість назвемо в Direct."
                  : fixed
                    ? "Модель представлена в одному розмірі — приміряйте в шоурумі або у своєму місті."
                    : p.sizes.length
                    ? `Не впевнені? Оберіть «${HELP_SIZE}» — підкажемо, як сяде модель, або пошиємо за вашими мірками.`
                    : "Розмір підберемо на примірці або пошиємо модель за вашими мірками."}
              </p>
            </div>
          </div>

          <div className="pdp-buy" ref={buyRef}>
            <button className={`btn btn-pink btn-block${added ? " is-done" : ""}`} onClick={buy}>
              {added ? (
                <>
                  <IconCheck /> Додано до запиту
                </>
              ) : (
                <>{p.status === "order" ? "Замовити пошив" : "Додати до запиту"}</>
              )}
            </button>
            <button className={`btn btn-line btn-square${wished ? " is-on" : ""}`} aria-label={wished ? "Прибрати з обраного" : "Додати в обране"} aria-pressed={wished} onClick={() => toggleWish(p.slug)}>
              <IconHeart filled={wished} />
            </button>
          </div>
          <div className="pdp-links">
            <a className="pdp-ask" href={site.directUrl} target="_blank" rel="noopener noreferrer">
              <IconDirect /> {p.price ? "Уточнити наявність у Direct" : "Дізнатися ціну в Direct"}
            </a>
            <a className="pdp-ask" href={site.phoneHref}>
              <IconPhone /> {site.phone}
            </a>
          </div>

          <div className="pdp-perks">
            <span>Примірка в усіх містах України</span>
            <span>Розстрочка · криптовалюта</span>
            <span>Доставка по всьому світу</span>
          </div>

          <div className="acc">
            <details open>
              <summary>Деталі</summary>
              <ul className="acc-list">
                {p.details.map((d) => (
                  <li key={d}>{d}</li>
                ))}
                {p.colors.length > 1 && <li>Відтінки: {p.colors.map((c) => c.name).join(", ")}</li>}
              </ul>
              {postUrl(p.source) && (
                <a className="acc-link" href={postUrl(p.source)!} target="_blank" rel="noopener noreferrer">
                  <IconInstagram /> Відео без фільтрів в Instagram
                </a>
              )}
            </details>
            <details>
              <summary>Примірка та доставка</summary>
              <p>
                Шоуруми в Харкові ({mainShowroom.address}) та Києві (ЖК Manhattan). Організуємо примірку в будь-якому місті України, відправляємо по всьому світу.{" "}
                <Link href="/info/fitting">Детальніше</Link>
              </p>
            </details>
            <details>
              <summary>Розстрочка та оплата</summary>
              <p>
                Розстрочка через магазин або банк — офіційно, з усіма документами. Приймаємо оплату криптовалютою. <Link href="/info/payment">Детальніше</Link>
              </p>
            </details>
            <details>
              <summary>Гарантія та обслуговування</summary>
              <p>
                Для виробів FURS_UA діють гарантія та довічне обслуговування. <Link href="/info/care">Детальніше</Link>
              </p>
            </details>
          </div>
        </div>
      </div>

      <div className={`buybar${showBar ? " is-on" : ""}`} aria-hidden={!showBar}>
        <div className="buybar-info">
          <span>{p.name}</span>
          <span>
            {p.price ?? PRICE_SIGN} · {[color, size].filter(Boolean).join(" · ")}
          </span>
        </div>
        <button className="btn btn-pink" onClick={buy} tabIndex={showBar ? 0 : -1}>
          {added ? <IconCheck /> : "До запиту"}
        </button>
      </div>

      {zoom !== null && (
        <div className="zoom" role="dialog" aria-modal="true" aria-label="Перегляд фото">
          <button className="zoom-x ico" aria-label="Закрити" onClick={() => setZoom(null)}>
            <IconClose />
          </button>
          <div className="zoom-track" ref={zoomRef} onScroll={onZoomScroll}>
            {photos.map((id) => (
              <div key={id} className="zoom-item">
                <Image src={img(id)} alt="" fill sizes="100vw" quality={90} className="zoom-img" />
              </div>
            ))}
          </div>
          {photos.length > 1 && (
            <>
              <button type="button" className="zoom-arrow is-prev" aria-label="Попереднє фото" onClick={() => zoomGo(-1)}>
                <IconChevron left />
              </button>
              <button type="button" className="zoom-arrow is-next" aria-label="Наступне фото" onClick={() => zoomGo(1)}>
                <IconChevron />
              </button>
              <p className="zoom-hint">
                {zoomSlide + 1} / {photos.length}
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
