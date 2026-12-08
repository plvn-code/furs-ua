"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { img } from "@/lib/catalog";
import { PRICE_SIGN, plural } from "@/lib/format";
import { useStore } from "@/lib/store";
import { IconClose, IconMinus, IconPlus } from "./Icons";

export function BagLines({ compact = false }: { compact?: boolean }) {
  const { bag, setQty, remove, closeBag } = useStore();
  return (
    <ul className={`lines${compact ? " is-compact" : ""}`}>
      {bag.map((l) => (
        <li key={l.key} className="line">
          <Link href={`/product/${l.slug}`} className="line-img" onClick={closeBag}>
            <Image src={img(l.photo)} alt={l.name} fill sizes="120px" />
          </Link>
          <div className="line-body">
            <div className="line-top">
              <Link href={`/product/${l.slug}`} className="line-name" onClick={closeBag}>
                {l.name}
              </Link>
              <button className="line-x" aria-label={`Видалити ${l.name}`} onClick={() => remove(l.key)}>
                <IconClose />
              </button>
            </div>
            <p className="line-opt">
              {[l.color, l.size ? `розмір ${l.size}` : "розмір підкажемо"].filter(Boolean).join(" · ")}
            </p>
            <div className="line-bottom">
              <div className="qty" role="group" aria-label="Кількість">
                <button aria-label="Менше" onClick={() => setQty(l.key, l.qty - 1)}>
                  <IconMinus />
                </button>
                <span aria-live="polite">{l.qty}</span>
                <button aria-label="Більше" onClick={() => setQty(l.key, l.qty + 1)} disabled={l.qty >= 9}>
                  <IconPlus />
                </button>
              </div>
              <span className="line-price">{l.price || PRICE_SIGN}</span>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function BagTotal() {
  const { count } = useStore();
  return (
    <div className="sum-row is-total">
      <span>
        {count} {plural(count, "модель", "моделі", "моделей")}
      </span>
      <strong>Вартість назве менеджер</strong>
    </div>
  );
}

export function BagDrawer() {
  const { bag, bagOpen, closeBag, count } = useStore();

  useEffect(() => {
    if (!bagOpen) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && closeBag();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [bagOpen, closeBag]);

  return (
    <div className={`drawer${bagOpen ? " is-open" : ""}`} aria-hidden={!bagOpen} inert={!bagOpen}>
      <button className="drawer-scrim" aria-label="Закрити" onClick={closeBag} tabIndex={-1} />
      <aside className="drawer-panel" role="dialog" aria-modal="true" aria-label="Ваш запит">
        <div className="drawer-head">
          <p className="eyebrow">
            Ваш запит <span>{count > 0 && `· ${count} ${plural(count, "модель", "моделі", "моделей")}`}</span>
          </p>
          <button className="ico" aria-label="Закрити" onClick={closeBag}>
            <IconClose />
          </button>
        </div>
        {bag.length === 0 ? (
          <div className="drawer-empty">
            <p className="display-s">Запит порожній</p>
            <p className="muted">Почніть із новинок сезону 2026/27 — соболь, куниця, норка.</p>
            <Link href="/catalog?c=new" className="btn btn-pink" onClick={closeBag}>
              Дивитись новинки
            </Link>
          </div>
        ) : (
          <>
            <div className="drawer-body">
              <BagLines />
            </div>
            <div className="drawer-foot">
              <BagTotal />
              <p className="muted small">Менеджер підтвердить наявність і розмір та назве вартість. Примірка в Харкові, Києві чи у вашому місті — або доставка по всьому світу.</p>
              <Link href="/checkout" className="btn btn-pink btn-block" onClick={closeBag}>
                Надіслати запит
              </Link>
              <Link href="/cart" className="btn btn-line btn-block" onClick={closeBag}>
                Переглянути запит
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
