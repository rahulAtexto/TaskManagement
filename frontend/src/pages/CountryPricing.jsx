import { useEffect, useState } from "react";
import axios from "axios";
import { CountrySelect } from "react-country-state-city";
import "react-country-state-city/dist/react-country-state-city.css";
import { useT } from "../i18n";
import { authHeaders, errorText } from "../utils/auth";

const EMPTY = { country: "", currency: "", currency_symbol: "", ft_test_rate: "", retest_rate: "" };

/**
 * Super Admin: default engineer rates per country (field test and retest, per day).
 * When a new engineer is added and his country is chosen, these rates are
 * filled in automatically. They can still be changed for that engineer.
 */
export default function CountryPricing() {
  const t = useT();
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [pickerKey, setPickerKey] = useState(0);
  const [editing, setEditing] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");

  const load = () =>
    axios.get("/api/country-pricing", authHeaders())
      .then((r) => setRows(r.data))
      .catch((err) => setError(t(errorText(err))));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  const pickCountry = (c) => {
    if (!c || !c.name) return setForm((f) => ({ ...f, country: "" }));
    const existing = rows.find((r) => r.country.toLowerCase() === c.name.toLowerCase());
    if (existing) {
      setEditing(true);
      setForm({ ...existing, ft_test_rate: String(existing.ft_test_rate), retest_rate: String(existing.retest_rate) });
    } else {
      // the country's own currency is suggested; it can be changed
      setEditing(false);
      setForm((f) => ({ ...f, country: c.name, currency: c.currency || "", currency_symbol: c.currency_symbol || "" }));
    }
  };

  const edit = (r) => {
    setEditing(true);
    setMsg(""); setError("");
    setForm({ ...r, ft_test_rate: String(r.ft_test_rate), retest_rate: String(r.retest_rate) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const reset = () => { setForm(EMPTY); setEditing(false); setPickerKey((k) => k + 1); };

  const save = async (e) => {
    e.preventDefault();
    setMsg(""); setError("");
    if (!form.country) return setError(t("Please choose the country"));
    if (!/^[A-Za-z]{2,10}$/.test(form.currency.trim())) return setError(t("Currency must be a code like INR, CNY or USD"));
    if (!(parseFloat(form.ft_test_rate) > 0) || !(parseFloat(form.retest_rate) > 0)) return setError(t("Both rates must be more than 0"));
    setSaving(true);
    try {
      await axios.put("/api/country-pricing", {
        country: form.country, currency: form.currency.trim().toUpperCase(),
        currency_symbol: form.currency_symbol.trim() || null,
        ft_test_rate: parseFloat(form.ft_test_rate), retest_rate: parseFloat(form.retest_rate),
      }, authHeaders());
      setMsg(t("Pricing saved for {c}", { c: form.country }));
      reset();
      load();
    } catch (err) {
      setError(t(errorText(err)));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (r) => {
    if (!window.confirm(t("Delete the pricing for {c}?", { c: r.country }))) return;
    try {
      await axios.delete(`/api/country-pricing/${r.id}`, authHeaders());
      setMsg(t("Pricing deleted for {c}", { c: r.country }));
      load();
    } catch (err) {
      setError(t(errorText(err)));
    }
  };

  const money = (r, v) => `${r.currency_symbol || ""}${Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 })} ${r.currency}`;
  const input = "w-full px-3 py-2 rounded-lg border border-gray-300 bg-gray-50 text-sm focus:border-blue-500 focus:outline-none";
  const shown = rows.filter((r) => !search.trim() || r.country.toLowerCase().includes(search.trim().toLowerCase()));
  const sym = form.currency_symbol || form.currency;

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">{t("Country pricing")}</h1>
        <p className="text-sm text-gray-500">
          {t("Field test and retest rates per day for each country. They are filled in automatically when a new engineer from that country is added, and can still be changed for that engineer.")}
        </p>
      </div>

      {msg && <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2">{msg}</div>}
      {error && <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2">{error}</div>}

      <form onSubmit={save} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-4">
        <p className="font-semibold text-gray-800">{editing ? t("Change pricing") : t("Add a country")}</p>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">{t("Country")} <span className="text-red-500">*</span></label>
            {editing ? (
              <div className={`${input} bg-gray-100`}>{form.country}</div>
            ) : (
              <CountrySelect key={pickerKey} onChange={pickCountry} placeHolder={t("Select Country")} />
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-gray-600 mb-1">{t("Currency code")} <span className="text-red-500">*</span></span>
              <input className={input} value={form.currency} maxLength={10} placeholder="INR"
                onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })} />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-gray-600 mb-1">{t("Symbol")}</span>
              <input className={input} value={form.currency_symbol} maxLength={10} placeholder="₹"
                onChange={(e) => setForm({ ...form, currency_symbol: e.target.value })} />
            </label>
          </div>
          {[["ft_test_rate", "Field test rate / day"], ["retest_rate", "Retest rate / day"]].map(([k, label]) => (
            <label key={k} className="block">
              <span className="block text-xs font-medium text-gray-600 mb-1">{t(label)} <span className="text-red-500">*</span></span>
              <div className="flex items-stretch">
                <span className="px-3 flex items-center rounded-l-lg border border-r-0 border-gray-300 bg-gray-100 text-sm font-semibold text-gray-700 min-w-[44px] justify-center">
                  {sym || "¤"}
                </span>
                <input type="number" min="0" step="any" className={`${input} rounded-l-none`} value={form[k]}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
              </div>
            </label>
          ))}
        </div>
        <div className="flex gap-2">
          <button type="submit" disabled={saving}
            className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold">
            {saving ? t("Saving...") : editing ? t("Save changes") : t("Add pricing")}
          </button>
          {(editing || form.country) && (
            <button type="button" onClick={reset} className="px-5 py-2 rounded-lg border border-gray-300 text-sm text-gray-700">
              {t("Cancel")}
            </button>
          )}
        </div>
      </form>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b flex items-center justify-between gap-3">
          <p className="font-semibold text-gray-800">{t("Countries")} <span className="text-gray-400 font-normal">({rows.length})</span></p>
          <input className={`${input} max-w-xs`} placeholder={t("Search country")} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-blue-50 text-gray-700">
              <tr>
                <th className="px-5 py-3 text-left font-medium">{t("Country")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Currency")}</th>
                <th className="px-5 py-3 text-right font-medium">{t("Field test rate / day")}</th>
                <th className="px-5 py-3 text-right font-medium">{t("Retest rate / day")}</th>
                <th className="px-5 py-3 text-right font-medium">{t("Actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {shown.length === 0 && (
                <tr><td colSpan={5} className="px-5 py-10 text-center text-gray-400">{t("No countries yet. Add one above.")}</td></tr>
              )}
              {shown.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3 font-medium text-gray-900">{r.country}</td>
                  <td className="px-5 py-3 text-gray-600">{r.currency_symbol ? `${r.currency_symbol} · ` : ""}{r.currency}</td>
                  <td className="px-5 py-3 text-right">{money(r, r.ft_test_rate)}</td>
                  <td className="px-5 py-3 text-right">{money(r, r.retest_rate)}</td>
                  <td className="px-5 py-3 text-right whitespace-nowrap">
                    <button onClick={() => edit(r)} className="text-blue-600 hover:underline text-xs font-semibold mr-3">{t("Edit")}</button>
                    <button onClick={() => remove(r)} className="text-red-600 hover:underline text-xs font-semibold">{t("Delete")}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
