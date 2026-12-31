/** Every rate is in US dollars. Only amounts from before that keep their old currency. */
export const USD = { code: "USD", symbol: "$" };

export const isUsd = (code) => (code || USD.code) === USD.code;

/** "$90", or "₹1,800 INR" for a task from before rates were in dollars. */
export function money(row, amount) {
  const code = currencyCode(row);
  const n = Number(amount || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });
  if (isUsd(code)) return `${USD.symbol}${n}`;
  const sym = row.currency_symbol && row.currency_symbol !== code ? row.currency_symbol : "";
  return `${sym}${n} ${code}`;
}

export function currencyCode(row) {
  return (row && row.currency) || USD.code;
}
