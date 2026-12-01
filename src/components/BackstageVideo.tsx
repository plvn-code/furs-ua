"use client";

import { useEffect, useRef } from "react";

/** The brand's backstage reel from the 2026/27 shoot — muted, plays only while on screen. */
export function BackstageVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.25 });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return <video ref={ref} className="fu-vid" src="/video/backstage.mp4" poster="/video/backstage.jpg" muted loop playsInline preload="metadata" aria-label="Бекстейдж зйомки колекції FURS_UA 2026/27" />;
}
