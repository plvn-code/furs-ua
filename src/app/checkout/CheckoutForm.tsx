"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BagTotal } from "@/components/BagDrawer";
import { img } from "@/lib/catalog";
import { PRICE_SIGN, plural } from "@/lib/format";
import { site } from "@/lib/site";
import { CONTACT, DELIVERY } from "@/lib/order";
import { useStore, type PlacedOrder } from "@/lib/store";
import { IconCheck, IconCopy, IconDirect, IconPhone } from "@/components/Icons";

export function CheckoutForm() {
  const { bag, count, ready, contact, saveContact, clearBag, setLastOrder } = useStore();
  const [f, setF] = useState({ name: "", phone: "+380 ", messenger: "", country: "", city: "", address: "", comment: "", measures: "", website: "" });
  const [delivery, setDelivery] = useState(DELIVERY[0].id);
  const [via, setVia] = useState(CONTACT[0].id);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<(PlacedOrder & { text?: string }) | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (contact) setF((v) => ({ ...v, ...contact }));
  }, [contact]);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((v) => ({ ...v, [k]: e.target.value }));
  const d = DELIVERY.find((x) => x.id === delivery)!;
  const word = (n: number) => plural(n, "модель", "моделі", "моделей");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSending(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: { name: f.name, phone: f.phone, messenger: f.messenger, city: d.showroom ? (d.id === "kyiv" ? "Київ" : "Харків") : f.city, address: d.showroom ? "" : f.address, comment: f.comment, measures: f.measures },
          delivery,
          contact: via,
          website: f.website,
          lines: bag.map((l) => ({ slug: l.slug, size: l.size, color: l.color, qty: l.qty })),
        }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; id?: string; count?: number; error?: string; direct?: boolean; text?: string } | null;
      if (!res.ok || !data?.ok || !data.id) throw new Error(data?.error || "Не вдалося надіслати запит. Спробуйте ще раз.");
      const order = { id: data.id, date: new Date().toISOString(), count: data.count ?? count };
      saveContact({ name: f.name, phone: f.phone, messenger: f.messenger, country: f.country, city: f.city, address: f.address });
      setLastOrder(order);
      clearBag();
      setDone({ ...order, text: data.direct ? data.text : undefined });
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Помилка мережі");
    } finally {
      setSending(false);
    }
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  if (done) {
    return (
      <div className="thanks wrap">
        <span className="thanks-ico">
          <IconCheck />
        </span>
        <p className="eyebrow">Запит {done.id}</p>
        <h1 className="display display-xl">{done.text ? "Майже готово!" : "Дякуємо!"}</h1>
        {done.text ? (
          <>
            <p className="thanks-text">Скопіюйте запит і надішліть нам у Direct — ми підтвердимо наявність, розмір і ціну та узгодимо примірку чи доставку.</p>
            <pre className="thanks-order">{done.text}</pre>
            <div className="thanks-ctas">
              <button className="btn btn-line" onClick={() => copy(done.text!)}>
                {copied ? <IconCheck /> : <IconCopy />} {copied ? "Скопійовано" : "Скопіювати"}
              </button>
              <a href={site.directUrl} target="_blank" rel="noopener noreferrer" className="btn btn-pink" onClick={() => copy(done.text!)}>
                <IconDirect /> Надіслати в Direct
              </a>
              <a href={site.phoneHref} className="btn btn-line">
                <IconPhone /> {site.phone}
              </a>
            </div>
          </>
        ) : (
          <>
            <p className="thanks-text">Ми отримали ваш запит. Звʼяжемося з вами найближчим часом — підтвердимо наявність, розмір і ціну.</p>
            <div className="thanks-ctas">
              <a href={site.directUrl} target="_blank" rel="noopener noreferrer" className="btn btn-pink">
                <IconDirect /> Написати нам
              </a>
              <Link href="/catalog" className="btn btn-line">
                Продовжити покупки
              </Link>
            </div>
          </>
        )}
        <ol className="thanks-steps">
          <li>
            <span>01</span>
            Підтвердимо наявність і розмір, назвемо вартість
          </li>
          <li>
            <span>02</span>
            Оплата, розстрочка або криптовалюта
          </li>
          <li>
            <span>03</span>
            Примірка в шоурумі, у вашому місті або доставка по світу
          </li>
        </ol>
      </div>
    );
  }

  if (ready && bag.length === 0) {
    return (
      <div className="empty wrap">
        <p className="display-s">Кошик порожній</p>
        <p className="muted">Додайте модель, щоб надіслати запит.</p>
        <Link href="/catalog" className="btn btn-pink">
          До каталогу
        </Link>
      </div>
    );
  }

  return (
    <form className="co wrap" onSubmit={submit}>
      <div className="co-main">
        <header className="co-head">
          <p className="eyebrow">Оформлення</p>
          <h1 className="display display-xl">Запит на примірку</h1>
        </header>

        <div className="co-note">
          <IconDirect />
          <p>Ціни ще не опубліковані, а онлайн-оплати на сайті немає: після запиту ми звʼяжемося з вами, підтвердимо наявність, розмір і ціну та узгодимо оплату, примірку чи доставку.</p>
        </div>

        <fieldset className="co-block">
          <legend>
            <span>01</span> Контакти
          </legend>
          <label className="field">
            <span>Імʼя та прізвище</span>
            <input required minLength={2} autoComplete="name" value={f.name} onChange={set("name")} placeholder="Олена Коваленко" />
          </label>
          <label className="field">
            <span>Телефон</span>
            <input required type="tel" inputMode="tel" autoComplete="tel" pattern="[\d\s\+\(\)\-]{9,20}" value={f.phone} onChange={set("phone")} />
          </label>
          <div className="field">
            <span>Де вам написати</span>
            <div className="seg" role="radiogroup" aria-label="Спосіб звʼязку">
              {CONTACT.map((c) => (
                <button type="button" key={c.id} role="radio" aria-checked={via === c.id} className={via === c.id ? "is-on" : ""} onClick={() => setVia(c.id)}>
                  {c.label}
                </button>
              ))}
            </div>
          </div>
          {via !== "phone" && (
            <label className="field">
              <span>{via === "instagram" ? "Ваш нік в Instagram" : via === "telegram" ? "Нік або номер у Telegram" : "Номер у месенджері (якщо інший)"}</span>
              <input autoComplete="off" value={f.messenger} onChange={set("messenger")} placeholder={via === "instagram" || via === "telegram" ? "@username" : "+380 …"} />
            </label>
          )}
        </fieldset>

        <fieldset className="co-block">
          <legend>
            <span>02</span> Доставка
          </legend>
          <div className="seg seg-2" role="radiogroup" aria-label="Спосіб доставки">
            {DELIVERY.map((x) => (
              <button type="button" key={x.id} role="radio" aria-checked={delivery === x.id} className={delivery === x.id ? "is-on" : ""} onClick={() => setDelivery(x.id)}>
                {x.label}
              </button>
            ))}
          </div>
          <p className="muted small">{d.showroom ? `Шоурум: ${d.id === "kyiv" ? "Київ, ЖК Manhattan" : "Харків, вул. Клочківська, 93"}. Час примірки узгодимо телефоном або в Direct.` : d.world ? "Вартість і терміни доставки у вашу країну підкажемо в Direct." : d.id === "city" ? "Організуємо примірку обраних моделей у вашому місті — деталі узгодимо телефоном." : "Відправка по всій Україні."}</p>
          {d.showroom ? null : (
            <>
              <label className="field">
                <span>{d.world ? "Країна та місто" : "Місто"}</span>
                <input required minLength={2} autoComplete="address-level2" value={f.city} onChange={set("city")} placeholder={d.world ? "Польща, Варшава" : "Одеса"} />
              </label>
              <label className="field">
                <span>{d.hint}</span>
                <input required value={f.address} onChange={set("address")} placeholder={d.place} />
              </label>
            </>
          )}
        </fieldset>

        <fieldset className="co-block">
          <legend>
            <span>03</span> Параметри та побажання
          </legend>
          <p className="muted small">Необовʼязково, але так ми підкажемо, як сяде модель: груди, талія, стегна та зріст у сантиметрах.</p>
          <label className="field">
            <span>Ваші параметри</span>
            <input value={f.measures} onChange={set("measures")} placeholder="Груди 94, талія 76, стегна 102, зріст 168" maxLength={160} />
          </label>
          <label className="field">
            <span>Коментар</span>
            <textarea rows={3} value={f.comment} onChange={set("comment")} placeholder="Подія, дата, звичний розмір, побажання…" maxLength={600} />
          </label>
          <label className="hp" aria-hidden>
            Website
            <input tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} />
          </label>
        </fieldset>
      </div>

      <aside className="co-side">
        <div className="co-sum">
          <p className="eyebrow">
            Ваш вибір · {count} {word(count)}
          </p>
          <ul className="co-lines">
            {bag.map((l) => (
              <li key={l.key}>
                <div className="co-img">
                  <Image src={img(l.photo)} alt="" fill sizes="72px" />
                  <i>{l.qty}</i>
                </div>
                <div>
                  <p className="co-name">{l.name}</p>
                  <p className="muted small">
                    {[l.color, l.size || "розмір підкажемо"].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <span>{l.price || PRICE_SIGN}</span>
              </li>
            ))}
          </ul>
          <div className="sum-row">
            <span>Отримання</span>
            <span>{d.showroom ? `шоурум · ${d.id === "kyiv" ? "Київ" : "Харків"}` : d.world ? "за кордон" : d.id === "city" ? "примірка у вашому місті" : "Нова пошта"}</span>
          </div>
          <BagTotal />
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="btn btn-pink btn-block" disabled={sending || !ready}>
            {sending ? "Надсилаємо…" : "Надіслати запит"}
          </button>
          <p className="muted small">Натискаючи кнопку, ви погоджуєтесь, що ми звʼяжемося з вами для підтвердження наявності та ціни.</p>
        </div>
      </aside>
    </form>
  );
}
