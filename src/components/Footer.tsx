import Link from "next/link";
import { activeCategories } from "@/lib/catalog";
import { site } from "@/lib/site";
import { IconDirect, IconInstagram, IconPhone, IconTelegram } from "./Icons";
import { Wordmark } from "./Brand";

export function Footer() {
  return (
    <footer className="ftr">
      <div className="wrap">
        <div className="ftr-cta">
          <p className="eyebrow">Особиста консультація</p>
          <p className="ftr-cta-title">Підберемо хутро, модель і посадку</p>
          <p className="ftr-cta-text">Напишіть нам у Direct або зателефонуйте — назвемо вартість, підкажемо розмір і запишемо на примірку в Харкові, Києві чи у вашому місті.</p>
          <div className="ftr-cta-btns">
            <a className="btn btn-pink" href={site.directUrl} target="_blank" rel="noopener noreferrer">
              <IconDirect /> Написати в Direct
            </a>
            <a className="btn btn-line" href={site.phoneHref}>
              <IconPhone /> {site.phone}
            </a>
          </div>
        </div>

        <div className="ftr-grid">
          <div className="ftr-brand">
            <Link href="/" className="ftr-logo" aria-label="На головну">
              <Wordmark className="ftr-word" />
            </Link>
            <p>
              Luxury fur atelier · {site.est}.
              <br />
              Натуральне хутро та індивідуальний пошив.
            </p>
          </div>
          <nav className="ftr-col" aria-label="Каталог">
            <p className="eyebrow">Колекція</p>
            <Link href="/catalog?c=new">Новинки</Link>
            {activeCategories().map((c) => (
              <Link key={c.id} href={`/catalog?c=${c.id}`}>
                {c.name}
              </Link>
            ))}
          </nav>
          <nav className="ftr-col" aria-label="Клієнтам">
            <p className="eyebrow">Клієнтам</p>
            <Link href="/info/atelier">Індивідуальний пошив</Link>
            <Link href="/info/fitting">Примірка та доставка</Link>
            <Link href="/info/payment">Розстрочка та оплата</Link>
            <Link href="/info/care">Догляд і гарантія</Link>
            <Link href="/about">Про FURS_UA</Link>
            <Link href="/info/contacts">Контакти</Link>
          </nav>
          <div className="ftr-col">
            <p className="eyebrow">Шоуруми</p>
            {site.showrooms.map((r) => (
              <a key={r.id} href={r.mapUrl} target="_blank" rel="noopener noreferrer" className="ftr-store">
                <b>{r.city}</b> · {r.address}
              </a>
            ))}
            <p className="ftr-store">{site.hours}</p>
            <p className="eyebrow ftr-sub">На звʼязку</p>
            <a href={site.phoneHref}>
              <IconPhone /> {site.phone}
            </a>
            <a href={site.instagramUrl} target="_blank" rel="noopener noreferrer">
              <IconInstagram /> @{site.instagram}
            </a>
            <a href={site.instagram2Url} target="_blank" rel="noopener noreferrer">
              <IconInstagram /> @{site.instagram2}
            </a>
            <a href={site.telegramUrl} target="_blank" rel="noopener noreferrer">
              <IconTelegram /> Telegram-канал
            </a>
          </div>
        </div>
      </div>

      <div className="ftr-mast wrap" aria-hidden>
        <Wordmark rules={false} />
      </div>

      <div className="wrap ftr-legal">
        <span>© {new Date().getFullYear()} FURS_UA · Харків · Київ</span>
        <span>Luxury fur atelier · {site.est}</span>
      </div>
    </footer>
  );
}
