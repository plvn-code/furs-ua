"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { site } from "@/lib/site";
import { Wordmark } from "./Brand";

/**
 * Full-screen video hero (manzari.com.ua-style): a slow, airy winter clip behind the white FURS_UA logo.
 * Desktop gets the 16:9 cut, phones a 9:16 crop of the same clip (separate files, chosen by media query).
 * The poster frame shows instantly; the video fades in once it can play. Reduced motion → poster only.
 */
export function Hero() {
  const ref = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  const [paused, setPaused] = useState(false);
  const [phone, setPhone] = useState<boolean | null>(null);
  const userPaused = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 760px)");
    const set = () => setPhone(mq.matches);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!v || phone === null) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPaused(true);
      return;
    }
    v.load();
    // autoplay can be refused (background tab, power saving) — retry when the tab shows up or on the first touch
    const kick = () => {
      if (v.paused && !userPaused.current) v.play().then(() => setPaused(false)).catch(() => {});
    };
    const evs = ["pointerdown", "touchstart", "scroll", "keydown"] as const;
    const vis = () => document.visibilityState === "visible" && kick();
    v.play().catch(() => {});
    document.addEventListener("visibilitychange", vis);
    evs.forEach((e) => window.addEventListener(e, kick, { passive: true }));
    return () => {
      document.removeEventListener("visibilitychange", vis);
      evs.forEach((e) => window.removeEventListener(e, kick));
    };
  }, [phone]);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      userPaused.current = false;
      v.play().catch(() => {});
    } else {
      userPaused.current = true;
      v.pause();
    }
  };

  const src = phone ? "/video/hero-m.mp4" : "/video/hero.mp4";
  const poster = phone ? "/video/hero-m.jpg" : "/video/hero.jpg";

  return (
    <section className="fu-hero" aria-label="FURS_UA — luxury fur atelier">
      <div className="fu-hero-media" style={{ "--poster": `url(${poster})` } as React.CSSProperties}>
        {phone !== null && (
          <video
            ref={ref}
            className={`fu-hero-video${on ? " is-on" : ""}`}
            muted
            autoPlay
            loop
            playsInline
            preload="auto"
            poster={poster}
            onPlaying={() => (setOn(true), setPaused(false))}
            onPause={() => setPaused(true)}
            aria-hidden
          >
            <source src={src} type="video/mp4" />
          </video>
        )}
        <div className="fu-hero-shade" />
      </div>

      <div className="fu-hero-copy">
        <p className="fu-hero-est">{site.est}</p>
        <h1 className="fu-hero-mast">
          <span className="sr-only">FURS_UA — шуби з натурального хутра, індивідуальний пошив. Шоуруми в Харкові та Києві, доставка по всьому світу</span>
          <Wordmark className="fu-hero-logo" animate />
        </h1>
        <p className="fu-hero-tag">Luxury fur atelier</p>
        <p className="fu-hero-sub">Натуральне хутро · Індивідуальний пошив</p>
        <div className="fu-hero-ctas">
          <Link href="/catalog" className="fu-btn fu-btn-w">
            Колекція 2026/27
          </Link>
          <Link href="/info/fitting" className="fu-btn fu-btn-ghost">
            Записатися на примірку
          </Link>
        </div>
      </div>

      <button className="fu-hero-play" onClick={toggle} aria-label={paused ? "Відтворити відео" : "Зупинити відео"}>
        {paused ? (
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M8 5v14l11-7z" fill="currentColor" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M7 5h3v14H7zM14 5h3v14h-3z" fill="currentColor" />
          </svg>
        )}
      </button>
      <a href="#collection" className="fu-hero-scroll" aria-label="До колекції">
        <i />
      </a>
    </section>
  );
}
