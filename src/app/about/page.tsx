import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Wordmark } from "@/components/Brand";
import { IconArrow, IconDirect, IconPhone, IconPin } from "@/components/Icons";
import { edImg } from "@/lib/catalog";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Про FURS_UA і шоуруми",
  description: "FURS_UA — luxury fur atelier, est. 2007: шуби з натурального хутра та індивідуальний пошив. Шоуруми в Харкові (вул. Клочківська, 93) та Києві (ЖК Manhattan), примірка в усіх містах України.",
};

const MOSAIC = ["DdLbRB-jacL_2", "DcLVFaPDU9-_0", "Dc2t0ekjK93_5", "DfhAD6skR4x_1", "Derz9IaET0X_0", "Dc2t0ekjK93_7"];

/** Copy is assembled from the brand's own words (bio and captions). No invented history or headcount. */
export default function AboutPage() {
  return (
    <div className="about">
      <section className="about-hero">
        <div className="about-hero-media">
          <Image src={edImg("Db780csDQ_m_2")} alt="" fill priority sizes="100vw" quality={85} className="about-img" />
        </div>
        <div className="about-hero-copy wrap">
          <p className="about-sub">{site.est}</p>
          <h1 className="about-mast">
            <Wordmark animate />
          </h1>
          <p className="about-sub">Luxury fur atelier</p>
        </div>
      </section>

      <section className="wrap about-letter" data-reveal>
        <p className="eyebrow">Натуральне хутро · індивідуальний пошив</p>
        <p className="letter-hi">Шуба, яку помічають. Жінка, яку запамʼятовують</p>
        <div className="letter-body">
          <p>
            Понад 20 років FURS_UA створює вироби з натурального хутра — від класичної норки до соболя, чорнобурки, шиншили та авторських моделей власного виробництва. Ми ретельно обираємо
            матеріали, стежимо за якістю кожної деталі та створюємо вироби, які хочеться носити роками.
          </p>
          <p>
            Уявіть простір, де зібрані десятки відтінків, фактур і силуетів, а кожен ряд — нова історія про розкіш. Соболь, норка, куниця, шиншила, песець, лама, рись — різні довжини, фасони,
            кольори й розміри: від стриманої елегантності до по-справжньому ефектних моделей. Понад 200 моделей у наявності.
          </p>
          <p>Приходьте на примірку до шоурумів у Харкові та Києві — або ми організуємо її у вашому місті. Обирайте не просто шубу. Оберіть ту саму, у якій ви почуватиметеся розкішно.</p>
        </div>
        <p className="letter-sign">
          З любовʼю — команда <Wordmark className="letter-word" rules={false} />
        </p>
      </section>

      <section className="mosaic wrap" aria-label="Зйомки FURS_UA">
        {MOSAIC.map((id, i) => (
          <div key={id} className="mosaic-item" data-reveal style={{ "--i": i } as React.CSSProperties}>
            <Image src={edImg(id)} alt="" fill sizes="(max-width: 760px) 50vw, 33vw" className="plx-img" />
          </div>
        ))}
      </section>

      <section className="wrap fu-rooms-page" aria-label="Шоуруми">
        {site.showrooms.map((r) => (
          <div key={r.id} className="fu-rooms-card" data-reveal>
            <p className="eyebrow">Шоурум</p>
            <p className="fu-rooms-city">{r.city}</p>
            <p>{r.address}</p>
            <p className="muted">{r.note}</p>
            <a href={r.mapUrl} target="_blank" rel="noopener noreferrer" className="lux-link">
              Маршрут
            </a>
          </div>
        ))}
        <div className="fu-rooms-card" data-reveal>
          <p className="eyebrow">Інші міста</p>
          <p className="fu-rooms-city">Уся Україна</p>
          <p>Примірка обраних моделей у вашому місті</p>
          <p className="muted">Доставка по всьому світу</p>
          <Link href="/info/fitting" className="lux-link">
            Як це працює
          </Link>
        </div>
      </section>

      <section className="wrap about-cta" data-reveal>
        <h2 className="display">Запис на примірку</h2>
        <p className="lux-lead">{site.hours}. Телефонуйте або пишіть у Direct — підберемо модель, хутро й посадку саме для вас.</p>
        <div className="info-ctas">
          <a href={site.directUrl} target="_blank" rel="noopener noreferrer" className="btn btn-pink">
            <IconDirect /> Написати в Direct
          </a>
          <a href={site.phoneHref} className="btn btn-line">
            <IconPhone /> {site.phone}
          </a>
          <a href={site.showrooms[0].mapUrl} target="_blank" rel="noopener noreferrer" className="btn btn-line">
            <IconPin /> Харків, {site.showrooms[0].address}
          </a>
          <Link href="/catalog" className="btn btn-line">
            Колекція <IconArrow />
          </Link>
        </div>
      </section>
    </div>
  );
}
