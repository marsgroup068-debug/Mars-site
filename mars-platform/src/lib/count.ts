/** "قطعة" with the right Arabic form for the number. */
export const pieces = (n: number) => n === 1 ? "قطعة واحدة" : n === 2 ? "قطعتين" : n <= 10 ? `${n} قطع` : `${n} قطعة`;
