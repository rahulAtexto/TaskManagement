import { useEffect, useState } from "react";
import axios from "axios";
import { useT, useI18n } from "../i18n";
import { authHeaders, errorText } from "../utils/auth";

const STATUS = {
  requested: ["Waiting for the engineer", "bg-amber-50 text-amber-700"],
  rejected: ["Sent back to the engineer", "bg-red-50 text-red-700"],
  submitted: ["Waiting for Tionix member", "bg-blue-50 text-blue-700"],
  member_approved: ["Waiting for Super Admin", "bg-purple-50 text-purple-700"],
  approved: ["Ready to dispatch", "bg-emerald-50 text-emerald-700"],
  dispatched: ["Dispatched", "bg-gray-100 text-gray-700"],
};

/**
 * Super Admin: device return after the work is completed.
 * The dropdown lists only engineers whose every task on a project has the
 * final approval. Members see the list of returns (read only).
 */
export default function DeviceReturnsPanel({ isSuper }) {
  const t = useT();
  const { lang } = useI18n();
  const [cands, setCands] = useState([]);
  const [returns, setReturns] = useState([]);
  const [pick, setPick] = useState("");
  const [form, setForm] = useState({ return_address: "", contact_name: "", contact_mobile: "", note: "" });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);

  const load = () => {
    axios.get("/api/device-returns", authHeaders()).then((r) => setReturns(r.data || [])).catch(() => {});
    if (isSuper) axios.get("/api/device-returns/candidates", authHeaders()).then((r) => setCands(r.data || [])).catch(() => {});
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [isSuper]);

  const chosen = cands.find((c) => `${c.project_id}|${c.engineer_id}` === pick);
  const choose = (v) => {
    setPick(v); setErr("");
    const c = cands.find((x) => `${x.project_id}|${x.engineer_id}` === v);
    // filled from the project; the Super Admin can change it
    setForm({ return_address: c?.default_address || "", contact_name: c?.default_contact || "",
              contact_mobile: c?.default_mobile || "", note: "" });
  };

  const unlock = async () => {
    setErr(""); setMsg("");
    if (!chosen) return setErr(t("Choose the engineer who has to return the devices"));
    if (!form.return_address.trim() || !form.contact_name.trim() || !form.contact_mobile.trim())
      return setErr(t("Return address, contact name and mobile are required"));
    setSaving(true);
    try {
      await axios.post("/api/device-returns", { project_id: chosen.project_id, engineer_id: chosen.engineer_id, ...form }, authHeaders());
      setMsg(t("Return unlocked. {name} has been told to return the devices.", { name: chosen.engineer_name }));
      setPick("");
      load();
    } catch (e) {
      setErr(t(errorText(e)));
    } finally {
      setSaving(false);
    }
  };

  if (!isSuper && returns.length === 0) return null;
  const active = returns.filter((r) => r.status !== "dispatched").length;
  const input = "w-full px-3 py-2 border border-gray-300 rounded-lg text-sm";
  const when = (d) => (d ? new Date(d).toLocaleString(lang === "zh" ? "zh-CN" : undefined) : "");

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm" data-testid="device-returns">
      <button type="button" onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-5 py-4 text-left">
        <span className="font-semibold text-gray-900">
          📦 {t("Device returns")}
          {isSuper && cands.length > 0 && (
            <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
              {t("{n} ready to unlock", { n: cands.length })}
            </span>
          )}
          {active > 0 && (
            <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">{t("{n} in progress", { n: active })}</span>
          )}
        </span>
        <span className="text-gray-400">{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className="px-5 pb-5 space-y-5">
          {msg && <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2">{msg}</div>}

          {isSuper && (
            <div className="rounded-xl border border-gray-200 p-4 space-y-3">
              <p className="text-sm font-semibold text-gray-800">{t("Unlock the return for an engineer")}</p>
              <p className="text-xs text-gray-500">
                {t("Only engineers whose tasks on the project are all completed (approved by the Tionix member and the Super Admin) are listed.")}
              </p>
              <select value={pick} onChange={(e) => choose(e.target.value)} className={input} data-testid="return-engineer">
                <option value="">{cands.length ? t("Choose engineer") : t("No engineer is ready to return devices")}</option>
                {cands.map((c) => (
                  <option key={`${c.project_id}|${c.engineer_id}`} value={`${c.project_id}|${c.engineer_id}`}>
                    {c.engineer_name} · {t("Project")} {c.project_id} · {c.devices.length} {t("devices")}
                  </option>
                ))}
              </select>
              {chosen && (
                <>
                  <p className="text-xs text-gray-600">
                    {t("Devices")}: {chosen.devices.map((d) => `${d.model_number} (${d.imei})`).join(", ")}
                  </p>
                  <textarea rows={2} className={input} placeholder={t("Return address")} value={form.return_address}
                    onChange={(e) => setForm({ ...form, return_address: e.target.value })} />
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input className={input} placeholder={t("Contact Person Name")} value={form.contact_name}
                      onChange={(e) => setForm({ ...form, contact_name: e.target.value })} />
                    <input className={input} placeholder={t("Mobile Number")} maxLength={20} value={form.contact_mobile}
                      onChange={(e) => setForm({ ...form, contact_mobile: e.target.value })} />
                  </div>
                  <input className={input} placeholder={t("Note for the engineer (optional)")} value={form.note}
                    onChange={(e) => setForm({ ...form, note: e.target.value })} />
                </>
              )}
              {err && <p className="text-sm text-red-600">{err}</p>}
              <button type="button" onClick={unlock} disabled={!chosen || saving}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 disabled:bg-gray-300 text-white text-sm font-semibold">
                {saving ? t("Saving...") : t("Unlock return device")}
              </button>
            </div>
          )}

          {returns.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-gray-500 border-b">
                  <tr>
                    <th className="py-2 pr-3">{t("Project")}</th><th className="pr-3">{t("Engineer")}</th>
                    <th className="pr-3">{t("Status")}</th><th className="pr-3">{t("How")}</th><th>{t("Return to")}</th>
                  </tr>
                </thead>
                <tbody>
                  {returns.map((r) => {
                    const [label, cls] = STATUS[r.status] || [r.status, "bg-gray-100"];
                    return (
                      <tr key={r.id} className="border-b last:border-0 align-top">
                        <td className="py-2 pr-3 font-medium">{r.project_id}</td>
                        <td className="pr-3">{r.engineer_name}</td>
                        <td className="pr-3">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${cls}`}>{t(label)}</span>
                          {r.status === "dispatched" && (
                            <div className="text-xs text-gray-500 mt-1">
                              {when(r.dispatched_at)}
                            </div>
                          )}
                          {r.status === "rejected" && r.review_note && <div className="text-xs text-red-600 mt-1">{r.review_note}</div>}
                        </td>
                        <td className="pr-3 text-xs">
                          {r.method === "courier"
                            ? `${t("Via courier")}${r.courier_company ? `: ${r.courier_company}` : ""}${r.tracking_number ? ` · ${r.tracking_number}` : ""}`
                            : r.method === "hand" ? `${t("By hand")}${r.receiver_name ? `: ${r.receiver_name}` : ""}` : "—"}
                        </td>
                        <td className="text-xs text-gray-600">{r.contact_name} · {r.contact_mobile}<br />{r.return_address}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
