/** "قطعة" with the right Arabic form for the number. */
export const pieces = (n: number) => n === 1 ? "قطعة واحدة" : n === 2 ? "قطعتين" : n <= 10 ? `${n} قطع` : `${n} قطعة`;

export const counts = (x: { posts_per_month: number; reels_per_month: number }) =>
  [x.reels_per_month && `${x.reels_per_month} ريل`, x.posts_per_month - x.reels_per_month && `${x.posts_per_month - x.reels_per_month} تصميم`].filter(Boolean).join(" و");

export const money = (amount: number, currency: string) =>
  new Intl.NumberFormat("ar-EG-u-nu-latn", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
export const PERIODS = { month: "كل شهر", quarter: "عن الـ 90 يوم" };
export const sessions = (n: number) => n === 0 ? "من غير تصوير" : `لحد ${n === 1 ? "جلسة تصوير واحدة" : n === 2 ? "جلستين تصوير" : n <= 10 ? `${n} جلسات تصوير` : `${n} جلسة تصوير`} في الشهر`;
