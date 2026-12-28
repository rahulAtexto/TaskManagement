import { useEffect, useMemo, useRef, useState } from "react";
import COUNTRIES from "../data/countries";

/**
 * Searchable list of every country (bundled, no download needed).
 * onChange gets { name, iso2, currency, currency_symbol } or null.
 */
export default function CountryPicker({ value, onChange, placeholder = "Select Country", disabled = false }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const box = useRef(null);
  const selected = COUNTRIES.find((c) => c.name.toLowerCase() === (value || "").toLowerCase()) || null;

  useEffect(() => {
    const close = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return COUNTRIES;
    return COUNTRIES.filter((c) =>
      c.name.toLowerCase().includes(s) || c.iso2.toLowerCase() === s || c.currency.toLowerCase() === s);
  }, [q]);

  const pick = (c) => {
    setOpen(false);
    setQ("");
    onChange(c ? { name: c.name, iso2: c.iso2, currency: c.currency, currency_symbol: c.symbol } : null);
  };

  return (
    <div ref={box} className="relative">
      <button type="button" disabled={disabled} onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-gray-300 bg-gray-50 text-left text-sm disabled:opacity-60">
        <span className={selected ? "text-gray-900" : "text-gray-400"}>
          {selected ? `${selected.emoji} ${selected.name}` : placeholder}
        </span>
        <span className="text-gray-400">▾</span>
      </button>
      {open && (
        <div className="absolute z-40 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg">
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search country"
            data-testid="country-search"
            className="w-full px-3 py-2 border-b border-gray-200 text-sm rounded-t-lg focus:outline-none" />
          <ul className="max-h-64 overflow-y-auto py-1" role="listbox">
            {selected && (
              <li><button type="button" onClick={() => pick(null)} className="w-full text-left px-3 py-1.5 text-xs text-gray-500 hover:bg-gray-50">Clear</button></li>
            )}
            {list.length === 0 && <li className="px-3 py-2 text-sm text-gray-400">No match</li>}
            {list.map((c) => (
              <li key={c.iso2 || c.name}>
                <button type="button" onClick={() => pick(c)} data-country={c.name}
                  className={`w-full text-left px-3 py-1.5 text-sm hover:bg-blue-50 flex items-center gap-2 ${selected?.name === c.name ? "bg-blue-50 font-semibold" : ""}`}>
                  <span>{c.emoji}</span>
                  <span className="flex-1">{c.name}</span>
                  <span className="text-xs text-gray-400">{c.currency}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="px-3 py-1.5 text-[11px] text-gray-400 border-t">{list.length} of {COUNTRIES.length} countries</p>
        </div>
      )}
    </div>
  );
}
