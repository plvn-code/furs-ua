/** Brand facts — from the Instagram profile @furs_ua (bio) and captions of @furs_ua / @furs_uaa.
 *  Bio: «LUXURY FUR ATELIER · Est. 2007 · Натуральный мех • Индивидуальный пошив · 📍Примерка: Харьков | ул. Клочковская, 93 ·
 *  Киев | ЖК Manhattan · +380 (63) 196 7785». Captions: «Рассрочка | Оплата криптой · Доставка: по всему миру»,
 *  «Доступны примерки во всех городах Украины», «Работаем с 10 до 20.00», Telegram t.me/furss_ua. */
export const site = {
  name: "FURS_UA",
  tagline: "Luxury fur atelier",
  est: "Est. 2007",
  about: "Натуральне хутро · Індивідуальний пошив",
  phone: "+380 63 196 77 85",
  phoneHref: "tel:+380631967785",
  hours: "Щодня з 10:00 до 20:00",
  showrooms: [
    {
      id: "kharkiv",
      city: "Харків",
      address: "вул. Клочківська, 93",
      note: "ЖК «Німецький проєкт» · шоурум FURS_UA",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=%D0%A5%D0%B0%D1%80%D0%BA%D1%96%D0%B2%2C+%D0%B2%D1%83%D0%BB.+%D0%9A%D0%BB%D0%BE%D1%87%D0%BA%D1%96%D0%B2%D1%81%D1%8C%D0%BA%D0%B0%2C+93",
    },
    {
      id: "kyiv",
      city: "Київ",
      address: "ЖК Manhattan",
      note: "Примірка за попереднім записом",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=%D0%9A%D0%B8%D1%97%D0%B2+%D0%96%D0%9A+Manhattan",
    },
  ],
  instagram: "furs_ua",
  instagramUrl: "https://www.instagram.com/furs_ua/",
  /** the brand's manager in Telegram — the product page CTA (client, 2026-12-09) */
  manager: "mgrbyfurs_uaa",
  managerUrl: "https://t.me/mgrbyfurs_uaa",
  instagram2: "furs_uaa",
  instagram2Url: "https://www.instagram.com/furs_uaa/",
  /** opens a Direct chat — the brand takes orders in Direct */
  directUrl: "https://ig.me/m/furs_ua",
  telegramUrl: "https://t.me/furss_ua",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3050",
};

export const mainShowroom = site.showrooms[0];
