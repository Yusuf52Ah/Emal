export const RUB_PER_USD = 81.904;

export function dollarsFromRubles(rubles: number) {
  return (rubles / RUB_PER_USD).toFixed(2);
}

export function rublesFromDollars(dollars: number) {
  return Math.round(dollars * RUB_PER_USD);
}

export function formatDollarsFromRubles(rubles: number) {
  return `$${new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(dollarsFromRubles(rubles)))}`;
}
