import { useEffect, useState } from "react";
import axios from "axios";
import { useT, useI18n } from "../i18n";
import { authHeaders, errorText } from "../utils/auth";
import AuthImage from "../components/AuthImage";
import LocationMap from "../components/LocationMap";

/** Member: check device-collection proof, then approve or reject. (The time limit is set with the timer.) */
export default function ProofReview() {
  const t = useT();
  const { lang } = useI18n();
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({});
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const r = await axios.get("/api/proofs/pending", authHeaders());
      setRows(r.data);
    } catch (err) {
      setError(t(errorText(err)));
    } finally {
      setLoading(false);
    }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  const fOf = (id) => {
    return form[id] || { note: "" };
  };
  const setFo = (id, k, v) => setForm((p) => ({ ...p, [id]: { ...fOf(id), [k]: v } }));

  const review = async (p, decision) => {
    setMsg(""); setError("");
    const fo = fOf(p.id);
    const body = { decision, note: fo.note };
    try {
      await axios.post(`/api/proofs/${p.id}/review`, body, authHeaders());
      setMsg(decision === "approve" ? t("Proof approved. You can now start the task.") : t("Proof rejected. The engineer will submit again."));
      load();
    } catch (err) {
      setError(t(errorText(err)));
    }
  };

  const input = "px-2 py-1.5 border border-gray-300 rounded-md text-sm w-full";

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">{t("Device proof check")}</h1>
        <p className="text-sm text-gray-500">{t("Check what the engineer collected. Approve it, or reject with a reason.")}</p>
      </div>

      {msg && <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2">{msg}</div>}
      {error && <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2">{error}</div>}

      {!loading && rows.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center text-gray-500">{t("No proof is waiting for you.")}</div>
      )}

      {rows.map((p) => (
        <div key={p.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-4">
          <div className="flex flex-wrap justify-between gap-2">
            <div>
              <p className="font-semibold text-gray-900">
                {t("Project")} {p.project_id} · {t("Task")} #{p.assignment_id}
                <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                  {p.kind === "return" ? t("Return device") : t("Collect device")}
                </span>
              </p>
              <p className="text-sm text-gray-500">
                {t("Engineer")}: {p.engineer_name} · {new Date(p.captured_at + "Z").toLocaleString(lang === "zh" ? "zh-CN" : undefined)}
              </p>
            </div>
            {p.return && (
              <span className={`self-start text-xs px-2.5 py-1 rounded-full font-semibold ${
                p.return.my_review === "admin" ? "bg-purple-50 text-purple-700" : "bg-amber-50 text-amber-700"}`}>
                {p.return.my_review === "admin"
                  ? (p.return.status === "member_approved"
                      ? t("Tionix member approved ({name}): final approval", { name: p.return.member_reviewed_by_name || "" })
                      : t("Final approval (member not yet checked)"))
                  : t("Step 1: Tionix member check")}
              </span>
            )}
          </div>

          {/* device return: where the devices go and how */}
          {p.kind === "return" && (
            <div className="grid sm:grid-cols-2 gap-3 text-sm" data-testid="return-delivery">
              <div className="rounded-lg bg-gray-50 border border-gray-200 px-4 py-3">
                <p className="text-xs text-gray-500">{t("How are the devices sent back?")}</p>
                {p.method === "courier" ? (
                  <p><b>{t("Via courier")}</b> <span className="text-gray-500">· {t("company and tracking number are added after approval")}</span></p>
                ) : p.method === "hand" ? (
                  <p><b>{t("By hand")}</b> <span className="text-gray-500">· {t("receiver is added after approval")}</span></p>
                ) : <p>—</p>}
              </div>
              {p.return && (
                <div className="rounded-lg bg-gray-50 border border-gray-200 px-4 py-3">
                  <p className="text-xs text-gray-500">{t("Return to")}</p>
                  <p>{p.return.contact_name} · {p.return.contact_mobile}</p>
                  <p className="text-gray-600 whitespace-pre-line">{p.return.return_address}</p>
                </div>
              )}
            </div>
          )}

          {p.latitude != null && (
            <LocationMap latitude={p.latitude} longitude={p.longitude} accuracy={p.accuracy_m} />
          )}

          {/* every device in this proof */}
          <div>
            <p className="text-sm font-semibold text-gray-800 mb-2">
              {t("Devices")} <span className="font-normal text-gray-400">({(p.devices || []).length})</span>
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {(p.devices || []).map((d, i) => (
                <div key={d.id || i} className="border border-gray-200 rounded-xl p-2 bg-gray-50/50">
                  <p className="text-xs font-semibold text-gray-600 mb-1">{t("Device")} {i + 1}</p>
                  <AuthImage src={d.photo} alt={`${t("Device photo")} ${i + 1}`} className="w-full h-40 rounded-lg" />
                  <div className="mt-2 text-sm space-y-0.5">
                    <div><span className="text-gray-500">{t("Model number")}:</span> <b>{d.model_number}</b></div>
                    <div><span className="text-gray-500">{t("IMEI")}:</span> <b>{d.imei}</b></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-gray-800 mb-2">{t("For all devices")}</p>
            <div className="grid sm:grid-cols-3 gap-3">
              {[["selfie", "Engineer selfie"], ["signature", "Signature"]].map(([k, label]) => (
                <div key={k}>
                  <p className="text-xs text-gray-500 mb-1">{t(label)}</p>
                  <AuthImage src={p.files[k]} alt={t(label)} className={`w-full h-40 rounded-lg ${k === "signature" ? "object-contain bg-white border" : ""}`} />
                </div>
              ))}
              <div className="text-sm self-end">
                <span className="text-gray-500">{t("Signed by")}:</span> <b>{p.signer_name}</b>
              </div>
            </div>
          </div>

          <div className="border-t pt-4 grid md:grid-cols-[1fr_auto] gap-3 items-end">
            <label className="block text-xs text-gray-600">{t("Note (needed to reject)")}
              <input className={input} value={fOf(p.id).note} onChange={(e) => setFo(p.id, "note", e.target.value)} />
            </label>
            <div className="flex gap-2">
              <button onClick={() => review(p, "approve")} className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold">{t("Approve")}</button>
              <button onClick={() => review(p, "reject")} className="px-4 py-2 rounded-lg border border-red-300 text-red-600 text-sm font-semibold">{t("Reject")}</button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
