/** "قطعة" with the right Arabic form for the number. */
export const pieces = (n: number) => n === 1 ? "قطعة واحدة" : n === 2 ? "قطعتين" : n <= 10 ? `${n} قطع` : `${n} قطعة`;

export const money = (amount: number, currency: string) =>
  new Intl.NumberFormat("ar-EG-u-nu-latn", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
export const PERIODS = { month: "كل شهر", quarter: "عن الـ 90 يوم" };
