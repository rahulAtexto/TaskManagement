/** "¥900" — an amount in the currency saved on the task (the engineer's currency). */
export function money(row, amount) {
  const sym = (row && (row.currency_symbol || row.currency)) || "₹";
  const n = Number(amount || 0);
  return `${sym}${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

export function currencyCode(row) {
  return (row && row.currency) || "INR";
}
