/**
 * Hours (a decimal like 6.5) as hours and minutes: "6 h 30 min".
 *   0.0172 -> "1 min", 0.004 -> "< 1 min", 2 -> "2 h", 6.5 -> "6 h 30 min"
 * Chinese is handled by the page translator ("{n} h {n} min" in zh.js).
 */
export function formatHours(hours, empty = "—") {
  if (hours === null || hours === undefined || hours === "" || Number.isNaN(Number(hours))) return empty;
  const totalMin = Math.round(Number(hours) * 60);
  if (totalMin <= 0) return Number(hours) > 0 ? "< 1 min" : "0 min";
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}
