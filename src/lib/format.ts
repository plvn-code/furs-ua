/** The brand gives prices on request (in Direct / by phone) — cards and pages show «Ціна за запитом». */
export const PRICE_SIGN = "Ціна за запитом";
export const PRICE_NOTE = "Вартість назвемо в Direct або телефоном";

/** 1 модель / 2 моделі / 5 моделей */
export function plural(n: number, one: string, few: string, many: string) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}
