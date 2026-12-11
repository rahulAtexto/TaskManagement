import { useEffect, useState } from "react";
import axios from "axios";
import { useT, useI18n } from "../i18n";
import { authHeaders, errorText } from "../utils/auth";
import AuthImage from "../components/AuthImage";

const toLocalInput = (d) => {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** Member: check device-collection proof, then approve with a timeline or reject. */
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
    if (form[id]) return form[id];
    const start = new Date();
    const end = new Date(Date.now() + 7 * 86400000);
    return { start: toLocalInput(start), end: toLocalInput(end), note: "" };
  };
  const setFo = (id, k, v) => setForm((p) => ({ ...p, [id]: { ...fOf(id), [k]: v } }));

  const review = async (p, decision) => {
    setMsg(""); setError("");
    const fo = fOf(p.id);
    const body = { decision, note: fo.note };
    if (decision === "approve" && p.kind === "collection") {
      body.timeline_start = fo.start;
      body.timeline_end = fo.end;
    }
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
        <p className="text-sm text-gray-500">{t("Check what the engineer collected. Approve and set the timeline, or reject with a reason.")}</p>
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
            {p.latitude != null && (
              <a className="text-sm text-blue-600" target="_blank" rel="noreferrer"
                href={`https://www.openstreetmap.org/?mlat=${p.latitude}&mlon=${p.longitude}#map=16/${p.latitude}/${p.longitude}`}>
                📍 {p.latitude.toFixed(5)}, {p.longitude.toFixed(5)} {p.accuracy_m ? `(±${Math.round(p.accuracy_m)} m)` : ""}
              </a>
            )}
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            {[["device_photo", "Device photo"], ["selfie", "Engineer selfie"], ["signature", "Signature"]].map(([k, label]) => (
              <div key={k}>
                <p className="text-xs text-gray-500 mb-1">{t(label)}</p>
                <AuthImage src={p.files[k]} alt={t(label)} className={`w-full h-40 rounded-lg ${k === "signature" ? "object-contain bg-white border" : ""}`} />
              </div>
            ))}
          </div>

          <div className="grid sm:grid-cols-3 gap-3 text-sm">
            <div><span className="text-gray-500">{t("Model number")}:</span> <b>{p.model_number}</b></div>
            <div><span className="text-gray-500">{t("IMEI")}:</span> <b>{p.imei}</b></div>
            <div><span className="text-gray-500">{t("Signed by")}:</span> <b>{p.signer_name}</b></div>
          </div>

          <div className="border-t pt-4 grid md:grid-cols-[1fr_1fr_1.4fr_auto] gap-3 items-end">
            {p.kind === "collection" ? (
              <>
                <label className="block text-xs text-gray-600">{t("Timeline start")}
                  <input type="datetime-local" className={input} value={fOf(p.id).start} onChange={(e) => setFo(p.id, "start", e.target.value)} />
                </label>
                <label className="block text-xs text-gray-600">{t("Timeline end")}
                  <input type="datetime-local" className={input} value={fOf(p.id).end} onChange={(e) => setFo(p.id, "end", e.target.value)} />
                </label>
              </>
            ) : (<><div /><div /></>)}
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
