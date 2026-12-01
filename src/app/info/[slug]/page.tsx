import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { INFO } from "@/lib/info";
import { site } from "@/lib/site";
import { IconDirect, IconInstagram, IconPhone } from "@/components/Icons";

type Params = Promise<{ slug: string }>;

export function generateStaticParams() {
  return Object.keys(INFO).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const page = INFO[(await params).slug];
  return page ? { title: page.title, description: page.lead } : {};
}

export default async function InfoPage({ params }: { params: Params }) {
  const slug = (await params).slug;
  const page = INFO[slug];
  if (!page) notFound();

  return (
    <div className="wrap page info">
      <nav className="info-nav" aria-label="Клієнтам">
        {Object.entries(INFO).map(([s, p]) => (
          <Link key={s} href={`/info/${s}`} className={s === slug ? "is-on" : ""} aria-current={s === slug ? "page" : undefined}>
            {p.title}
          </Link>
        ))}
      </nav>
      <article className="info-body">
        <header className="page-head">
          <p className="eyebrow">Клієнтам</p>
          <h1 className="display display-xl">{page.title}</h1>
          <p className="info-lead">{page.lead}</p>
        </header>
        {page.blocks.map((b) => (
          <section key={b.h} className="info-block" data-reveal>
            <h2>{b.h}</h2>
            {b.p.length > 2 ? (
              <ul>
                {b.p.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            ) : (
              b.p.map((t) => <p key={t}>{t}</p>)
            )}
          </section>
        ))}
        <div className="info-ctas">
          <a href={site.directUrl} target="_blank" rel="noopener noreferrer" className="btn btn-pink">
            <IconDirect /> Написати в Direct
          </a>
          <a href={site.phoneHref} className="btn btn-line">
            <IconPhone /> {site.phone}
          </a>
          <a href={site.instagramUrl} target="_blank" rel="noopener noreferrer" className="btn btn-line">
            <IconInstagram /> @{site.instagram}
          </a>
        </div>
      </article>
    </div>
  );
}
