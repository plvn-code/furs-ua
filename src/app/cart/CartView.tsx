"use client";

import Link from "next/link";
import { BagLines, BagTotal } from "@/components/BagDrawer";
import { plural } from "@/lib/format";
import { useStore } from "@/lib/store";

export function CartView() {
  const { bag, count, ready } = useStore();
  return (
    <div className="wrap page">
      <header className="page-head">
        <p className="eyebrow">{ready && count > 0 ? `${count} ${plural(count, "модель", "моделі", "моделей")}` : "FURS_UA"}</p>
        <h1 className="display display-xl">Кошик</h1>
      </header>
      {ready && bag.length === 0 ? (
        <div className="empty">
          <p className="display-s">Тут поки порожньо</p>
          <p className="muted">Зазирніть у новинки — колекція 2026/27 уже в шоурумах.</p>
          <Link href="/catalog?c=new" className="btn btn-pink">
            Новинки
          </Link>
        </div>
      ) : (
        <div className="cart">
          <BagLines />
          <aside className="cart-side">
            <BagTotal />
            <p className="muted small">Менеджер підтвердить наявність і розмір та назве вартість. Примірка в Харкові, Києві чи у вашому місті — або доставка по всьому світу.</p>
            <Link href="/checkout" className="btn btn-pink btn-block">
              Надіслати запит
            </Link>
            <Link href="/catalog" className="btn btn-line btn-block">
              Продовжити покупки
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
