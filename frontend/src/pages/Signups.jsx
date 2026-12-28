import { useEffect, useState } from "react";
import axios from "axios";
import { useT } from "../i18n";
import { authHeaders, errorText } from "../utils/auth";
import AuthImage from "../components/AuthImage";

/** Super Admin: approve or reject new customers and engineers. */
export default function Signups() {
  const t = useT();
  const [status, setStatus] = useState("pending");
  const [data, setData] = useState({ customers: [], engineers: [] });
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState({});        // engineer id -> {manager_id, ft, re}
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  // Open the engineer's resume (the file needs the login, so fetch it first)
  const openResume = async (e) => {
    try {
      const res = await axios.get(`/api/signups/engineer/${e.id}/file/resume`, { ...authHeaders(), responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const type = res.data.type || "";
      if (type.includes("pdf")) {
        window.open(url, "_blank", "noopener");
      } else {
        const a = document.createElement("a");
        const cd = res.headers["content-disposition"] || "";
        a.href = url;
        a.download = (cd.match(/filename="?([^";]+)"?/) || [])[1] || `resume-${e.user_id}`;
        a.click();
      }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      alert(t("Could not open the resume"));
    }
  };

  const load = async () => {
    setError("");
    try {
      const [s, m] = await Promise.all([
        axios.get(`/api/signups?status=${status}`, authHeaders()),
        axios.get("/api/members", authHeaders()),
      ]);
      setData(s.data);
      setMembers(m.data);
    } catch (err) {
      setError(t(errorText(err)));
    }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [status]);

  const act = async (url, body) => {
    setMsg(""); setError("");
    try {
      const res = await axios.post(url, body || {}, authHeaders());
      setMsg(t(res.data.message));
      load();
    } catch (err) {
      setError(t(errorText(err)));
    }
  };

  // country pricing (default rates per country), used to pre-fill engineer rates
  const [prices, setPrices] = useState([]);
  useEffect(() => {
    axios.get("/api/country-pricing", authHeaders()).then((r) => setPrices(r.data)).catch(() => setPrices([]));
  }, []);
  const priceFor = (e) => prices.find((p) => p.country.toLowerCase() === (e.country || "").trim().toLowerCase());
  const ef = (id) => {
    if (form[id]) return form[id];
    const e = data.engineers.find((x) => x.id === id);
    const p = e && priceFor(e);
    return { manager_id: "", ft: p ? String(p.ft_test_rate) : "", re: p ? String(p.retest_rate) : "" };
  };
  const setEf = (id, k, v) => setForm((p) => ({ ...p, [id]: { ...ef(id), [k]: v } }));
  const input = "px-2 py-1.5 border border-gray-300 rounded-md text-sm w-full";

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">{t("Sign-up approvals")}</h1>
          <p className="text-sm text-gray-500">{t("New customers and engineers wait here until you approve them.")}</p>
        </div>
        <div className="flex gap-2">
          {["pending", "rejected"].map((s) => (
            <button key={s} onClick={() => setStatus(s)}
              className={`px-4 py-2 rounded-xl text-sm font-medium ${status === s ? "bg-blue-600 text-white" : "bg-white border border-gray-300"}`}>
              {t(s === "pending" ? "Waiting" : "Rejected")}
            </button>
          ))}
        </div>
      </div>

      {msg && <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2">{msg}</div>}
      {error && <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2">{error}</div>}

      <section className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
        <h2 className="font-semibold text-gray-800 mb-4">{t("Customers")} ({data.customers.length})</h2>
        {data.customers.length === 0 ? (
          <p className="text-sm text-gray-500">{t("Nothing here.")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-gray-500 border-b">
                <tr>
                  <th className="py-2 pr-3">{t("Company name")}</th><th className="pr-3">{t("Login ID")}</th>
                  <th className="pr-3">{t("Email")}</th><th className="pr-3">{t("Mobile")}</th>
                  <th className="pr-3">{t("Country")}</th><th></th>
                </tr>
              </thead>
              <tbody>
                {data.customers.map((c) => (
                  <tr key={c.id} className="border-b last:border-0">
                    <td className="py-2 pr-3 font-medium">{c.company_name}</td>
                    <td className="pr-3">{c.username}</td>
                    <td className="pr-3">{c.email}</td>
                    <td className="pr-3">{c.mobile}</td>
                    <td className="pr-3">{[c.city, c.country].filter(Boolean).join(", ")}</td>
                    <td className="py-2 text-right whitespace-nowrap space-x-2">
                      <button onClick={() => act(`/api/signups/customer/${c.id}/approve`)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold">{t("Approve")}</button>
                      {status === "pending" && (
                        <button onClick={() => act(`/api/signups/customer/${c.id}/reject`)}
                          className="px-3 py-1.5 rounded-lg bg-white border border-red-300 text-red-600 text-xs font-semibold">{t("Reject")}</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
        <h2 className="font-semibold text-gray-800 mb-1">{t("Engineers")} ({data.engineers.length})</h2>
        <p className="text-xs text-gray-500 mb-4">{t("To approve, choose the Tionix member they work under and set their day rates.")}</p>
        {data.engineers.length === 0 ? (
          <p className="text-sm text-gray-500">{t("Nothing here.")}</p>
        ) : (
          <div className="space-y-4">
            {data.engineers.map((e) => (
              <div key={e.id} className="border border-gray-200 rounded-xl p-4 grid md:grid-cols-[auto_1fr_1fr] gap-4">
                <div className="flex flex-col gap-2">
                  {e.has_resume ? (
                    <button type="button" onClick={() => openResume(e)}
                      className="px-3 py-2 rounded-lg border border-blue-300 text-blue-700 text-sm font-semibold hover:bg-blue-50">
                      📄 {t("View resume")}
                    </button>
                  ) : (
                    <span className="text-xs text-gray-400">{t("No resume")}</span>
                  )}
                  {/* Older sign-ups sent an ID proof and photo instead */}
                  {(e.has_photo || e.has_id_proof) && (
                    <div className="flex gap-2">
                      {e.has_photo && <AuthImage src={`/api/signups/engineer/${e.id}/file/photo`} alt={t("Your photo")} className="w-20 h-20 rounded-lg" />}
                      {e.has_id_proof && <AuthImage src={`/api/signups/engineer/${e.id}/file/id_proof`} alt={t("ID proof")} className="w-20 h-20 rounded-lg" />}
                    </div>
                  )}
                </div>
                <div className="text-sm space-y-1">
                  <p className="font-semibold text-gray-900">{e.name} <span className="text-gray-400 font-normal">({e.user_id})</span></p>
                  <p className="text-gray-600">{e.email} · {e.mobile}</p>
                  <p className="text-gray-600">{[e.city, e.country].filter(Boolean).join(", ")}</p>
                  {e.skills && <p className="text-gray-500">{t("Skills")}: {e.skills}</p>}
                </div>
                <div className="space-y-2">
                  <select className={input} value={ef(e.id).manager_id} onChange={(ev) => setEf(e.id, "manager_id", ev.target.value)}>
                    <option value="">{t("Choose member")}</option>
                    {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    {[["ft", "FT rate / day"], ["re", "Retest rate / day"]].map(([k, ph]) => (
                      <div key={k} className="flex items-stretch">
                        <span className="px-2 flex items-center rounded-l-md border border-r-0 border-gray-300 bg-gray-100 text-xs font-semibold text-gray-700"
                          title={priceFor(e)?.currency || ""}>
                          {priceFor(e)?.currency_symbol || priceFor(e)?.currency || "¤"}
                        </span>
                        <input className={`${input} rounded-l-none`} type="number" min="0" placeholder={t(ph)}
                          value={ef(e.id)[k]} onChange={(ev) => setEf(e.id, k, ev.target.value)} />
                      </div>
                    ))}
                  </div>
                  {priceFor(e) && (
                    <p className="text-[11px] text-blue-700">
                      {t("Filled in from the pricing for {c} ({cur}). You can change them.", { c: priceFor(e).country, cur: priceFor(e).currency })}
                    </p>
                  )}
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => act(`/api/signups/engineer/${e.id}/approve`, {
                        manager_id: Number(ef(e.id).manager_id),
                        ft_test_rate_per_day: Number(ef(e.id).ft),
                        retest_rate_per_day: Number(ef(e.id).re),
                        rate_currency: priceFor(e)?.currency || null,
                        rate_currency_symbol: priceFor(e)?.currency_symbol || null,
                      })}
                      disabled={!ef(e.id).manager_id || !ef(e.id).ft || !ef(e.id).re}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 disabled:bg-emerald-300 text-white text-xs font-semibold">{t("Approve")}</button>
                    {status === "pending" && (
                      <button onClick={() => act(`/api/signups/engineer/${e.id}/reject`)}
                        className="px-3 py-1.5 rounded-lg bg-white border border-red-300 text-red-600 text-xs font-semibold">{t("Reject")}</button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
