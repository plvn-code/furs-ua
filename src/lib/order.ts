/** Receiving the order: a fitting in the Kharkiv / Kyiv showroom, a fitting in another city, Nova Poshta or abroad
 *  (captions: «Доступны примерки во всех городах Украины», «Доставка: по всему миру»). */
export const DELIVERY: { id: string; label: string; hint: string; place: string; showroom?: boolean; world?: boolean }[] = [
  { id: "kharkiv", label: "Примірка в шоурумі · Харків", hint: "", place: "", showroom: true },
  { id: "kyiv", label: "Примірка в шоурумі · Київ", hint: "", place: "", showroom: true },
  { id: "city", label: "Примірка в моєму місті", hint: "Місто", place: "Одеса" },
  { id: "np", label: "Нова пошта", hint: "Місто та номер відділення або адреса", place: "Львів, відділення № 12" },
  { id: "world", label: "Доставка за кордон", hint: "Країна, місто та адреса", place: "Польща, Варшава, вул. …", world: true },
];

export const CONTACT: { id: string; label: string }[] = [
  { id: "instagram", label: "Instagram" },
  { id: "phone", label: "Дзвінок" },
  { id: "telegram", label: "Telegram" },
  { id: "viber", label: "Viber" },
];

/** size option when the customer wants the manager to pick it */
export const HELP_SIZE = "Підберіть мені";
