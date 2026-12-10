import Image from "next/image";
import Link from "next/link";
import { Hero } from "@/components/Hero";
import { ProductCard } from "@/components/ProductCard";
import { BackstageVideo } from "@/components/BackstageVideo";
import { IconDirect, IconPhone, IconPin } from "@/components/Icons";
import { CATEGORIES, countIn, edImg, getProduct, img, toCard } from "@/lib/catalog";
import { liveProducts } from "@/lib/catalog-live";
import { plural } from "@/lib/format";
import { site } from "@/lib/site";

export const revalidate = 120;

/** two large collection tiles (manzari-style split) + four smaller ones */
const BIG = [
  { id: "sable", photo: "Db780csDQ_m_0", ed: true, title: "Колекція виробів із соболя" },
  { id: "marten", photo: "gbm4", ed: true, title: "Куниця Baum Marten і Stone Marten" },
] as const;
const SMALL = ["mink", "rare", "vests", "outer"] as const;

/** the atelier's promises — each one is a line from the brand's captions */
const SERVICE = [
  ["Індивідуальний пошив", "За вашими параметрами: хутро, відтінок, довжина й комір — від класичної норки до соболя та шиншили."],
  ["Примірка в усіх містах", "Шоуруми в Харкові та Києві, а в інших містах України організуємо примірку обраних моделей."],
  ["Розстрочка", "Через магазин або банк — офіційно, з документальним підтвердженням. Умови погоджуємо індивідуально."],
  ["Оплата криптовалютою", "Приймаємо криптовалюту — деталі надішле менеджер після підтвердження замовлення."],
  ["Доставка по всьому світу", "Відправляємо по Україні та за кордон зручним для вас способом."],
  ["Гарантія та обслуговування", "Довічне обслуговування виробів FURS_UA — сервіс, що залишається з вами на роки."],
] as const;

export default async function Home() {
  const products = await liveProducts();
  const lead = getProduct("long-sable-hrafit", products) ?? products[0];
  // new arrivals — originals from the client's Telegram group
  // a model hidden in the admin simply drops out of the rail
  const fresh = ["kunytsia-z-kapiushonom", "pliusheva-norka-z-kapiushonom", "lysytsia-pid-rys", "baum-marten-lavender"]
    .map((slug) => getProduct(slug, products))
    .filter((p) => p !== null)
    .map(toCard);

  return (
    <>
      <Hero />

      {/* ── collections ── */}
      <section id="collection" className="fu-sec" aria-labelledby="col-h">
        <header className="lux-head wrap" data-reveal>
          <p className="eyebrow">Хутряне ательє FURS_UA</p>
          <h2 id="col-h" className="display">
            Колекція 2026/27
          </h2>
          <p className="lux-lead">Соболь, куниця, норка, шиншила, рись і чорнобурка — понад 200 моделей у наявності та пошив за вашими мірками.</p>
        </header>
        <div className="fu-split">
          {BIG.map((b, i) => {
            const c = CATEGORIES.find((x) => x.id === b.id)!;
            return (
              <Link key={b.id} href={`/catalog?c=${b.id}`} className="fu-split-item" data-reveal style={{ "--i": i } as React.CSSProperties}>
                <Image src={b.ed ? edImg(b.photo) : img(b.photo)} alt={c.name} fill sizes="(max-width: 760px) 100vw, 50vw" quality={85} className="fu-zoom" />
                <span className="fu-split-cap">
                  <span className="fu-split-t">{b.title}</span>
                  <span className="fu-line-link">Дивитись</span>
                </span>
              </Link>
            );
          })}
        </div>
        <div className="fu-tiles wrap">
          {SMALL.map((id, i) => {
            const c = CATEGORIES.find((x) => x.id === id)!;
            const n = countIn(id, products);
            return (
              <Link key={id} href={`/catalog?c=${id}`} className="fu-tile" data-reveal style={{ "--i": i } as React.CSSProperties}>
                <span className="fu-tile-media">
                  <Image src={img(c.cover)} alt={c.name} fill sizes="(max-width: 760px) 50vw, 25vw" className="fu-zoom" />
                </span>
                <span className="fu-tile-name">{c.name}</span>
                <span className="fu-tile-note">
                  {c.note} · {n} {plural(n, "модель", "моделі", "моделей")}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ── new in ── */}
      <section className="fu-sec" aria-labelledby="new-h">
        <header className="lux-head wrap" data-reveal>
          <p className="eyebrow">Нові надходження</p>
          <h2 id="new-h" className="display">
            Новинки сезону
          </h2>
          <Link href="/catalog?c=new" className="lux-link">
            Усі новинки
          </Link>
        </header>
        <div className="edit wrap">
          <Link href={`/product/${lead.slug}`} className="edit-main" data-reveal>
            <div className="edit-media">
              <Image src={edImg("g6034")} alt={lead.name} fill sizes="(max-width: 960px) 100vw, 50vw" quality={85} className="plx-img" />
            </div>
            <span className="edit-cap">
              <span>{lead.name}</span>
              <span>{lead.price ?? "Єдиний екземпляр"}</span>
            </span>
          </Link>
          <div className="edit-grid">
            {fresh.map((c) => (
              <ProductCard key={c.slug} card={c} sizes="(max-width: 960px) 50vw, 24vw" />
            ))}
          </div>
        </div>
      </section>

      {/* ── campaign: the 2026/27 shoot ── */}
      <section className="fu-sec fu-camp" aria-labelledby="camp-h">
        <div className="fu-camp-in wrap">
          <div className="fu-camp-copy" data-reveal>
            <p className="eyebrow">The new season has arrived</p>
            <h2 id="camp-h" className="display">
              Нова колекція.
              <br />
              Нові ікони.
            </h2>
            <p className="lux-lead">Натуральне хутро, бездоганні силуети, вишукані фактури, глибокі відтінки. Це не просто шуба на зиму — це та сама річ, навколо якої будується весь образ.</p>
            <Link href="/product/sobolyna-shuba-kolektsiia-26-27" className="lux-link">
              Модель зі зйомки
            </Link>
          </div>
          <div className="fu-camp-media">
            <figure className="fu-camp-a" data-reveal>
              <Image src={edImg("DdLbRB-jacL_0")} alt="Дві моделі в соболиних шубах FURS_UA — зйомка колекції 2026/27" fill sizes="(max-width: 760px) 60vw, 26vw" quality={85} className="fu-zoom" />
            </figure>
            <figure className="fu-camp-b" data-reveal style={{ "--i": 1 } as React.CSSProperties}>
              <BackstageVideo />
              <figcaption>Backstage</figcaption>
            </figure>
            <figure className="fu-camp-c" data-reveal style={{ "--i": 2 } as React.CSSProperties}>
              <Image src={edImg("Dc2t0ekjK93_3")} alt="" fill sizes="(max-width: 760px) 40vw, 18vw" quality={85} className="fu-zoom" />
            </figure>
          </div>
        </div>
      </section>

      {/* ── brand statement (their own line) ── */}
      <section className="fu-state" aria-labelledby="st-h">
        <div className="fu-state-media">
          <Image src={edImg("DcLVFaPDU9-_3")} alt="" fill sizes="(max-width: 760px) 100vw, 50vw" quality={85} className="plx-img" />
        </div>
        <div className="fu-state-copy" data-reveal>
          <p className="eyebrow">Понад 20 років у світі хутра</p>
          <h2 id="st-h" className="fu-state-t">Розкіш, яку видно без логотипів</h2>
          <p className="lux-lead">Ми ретельно обираємо хутро, стежимо за якістю кожної деталі та створюємо вироби, які хочеться носити роками. Шуба, яку помічають. Жінка, яку запамʼятовують.</p>
          <Link href="/catalog?c=rare" className="lux-link">
            Рідкісне хутро
          </Link>
        </div>
      </section>

      {/* ── atelier service ── */}
      <section className="fu-sec" aria-labelledby="svc-h">
        <header className="lux-head wrap" data-reveal>
          <p className="eyebrow">Сервіс ательє</p>
          <h2 id="svc-h" className="display">
            Розкіш на ваших умовах
          </h2>
        </header>
        <ul className="fu-svc wrap">
          {SERVICE.map(([h, p], i) => (
            <li key={h} data-reveal style={{ "--i": i % 3 } as React.CSSProperties}>
              <p className="fu-svc-h">{h}</p>
              <p className="fu-svc-p">{p}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── showrooms ── */}
      <section className="fu-room" aria-labelledby="room-h">
        <div className="fu-room-media" data-reveal>
          <Image src={edImg("DcRNdUwDZPc_0")} alt="Довга соболина шуба FURS_UA" fill sizes="(max-width: 960px) 100vw, 50vw" quality={85} className="plx-img" />
        </div>
        <div className="fu-room-copy" data-reveal>
          <p className="eyebrow">Шоуруми</p>
          <h2 id="room-h" className="display">
            Харків · Київ
          </h2>
          <div className="fu-room-list">
            {site.showrooms.map((r) => (
              <a key={r.id} href={r.mapUrl} target="_blank" rel="noopener noreferrer" className="fu-room-item">
                <span className="fu-room-city">{r.city}</span>
                <span className="fu-room-addr">{r.address}</span>
                <span className="fu-room-note">{r.note}</span>
              </a>
            ))}
          </div>
          <p className="lux-lead">{site.hours}. Підберемо модель, хутро й посадку саме під вас — а в інших містах організуємо примірку.</p>
          <div className="fu-room-ctas">
            <a href={site.directUrl} target="_blank" rel="noopener noreferrer" className="btn btn-pink">
              <IconDirect /> Записатися на примірку
            </a>
            <a href={site.phoneHref} className="btn btn-line">
              <IconPhone /> {site.phone}
            </a>
          </div>
          <a href={site.showrooms[0].mapUrl} target="_blank" rel="noopener noreferrer" className="fu-room-map">
            <IconPin /> Маршрут до шоуруму в Харкові
          </a>
        </div>
      </section>
    </>
  );
}
