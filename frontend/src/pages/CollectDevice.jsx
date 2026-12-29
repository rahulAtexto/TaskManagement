import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import axios from "axios";
import { useT, STAGE_LABELS } from "../i18n";
import { authHeaders, errorText } from "../utils/auth";
import { getPosition } from "../utils/location";
import LocationMap from "../components/LocationMap";
import LiveSelfie from "../components/LiveSelfie";

/* ---------- signature pad (finger or mouse) ---------- */
function SignaturePad({ onChange }) {
  const t = useT();
  const ref = useRef(null);
  const drawing = useRef(false);
  const hasInk = useRef(false);

  useEffect(() => {
    const c = ref.current;
    const ratio = window.devicePixelRatio || 1;
    c.width = c.offsetWidth * ratio;
    c.height = c.offsetHeight * ratio;
    const ctx = c.getContext("2d");
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#111827";
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);
  }, []);

  const point = (e) => {
    const r = ref.current.getBoundingClientRect();
    const p = e.touches ? e.touches[0] : e;
    return { x: p.clientX - r.left, y: p.clientY - r.top };
  };
  const start = (e) => {
    e.preventDefault();
    drawing.current = true;
    const ctx = ref.current.getContext("2d");
    const { x, y } = point(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };
  const move = (e) => {
    if (!drawing.current) return;
    e.preventDefault();
    const ctx = ref.current.getContext("2d");
    const { x, y } = point(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    hasInk.current = true;
  };
  const end = () => {
    if (!drawing.current) return;
    drawing.current = false;
    if (hasInk.current) ref.current.toBlob((b) => onChange(b), "image/png");
  };
  const clear = () => {
    const c = ref.current;
    const ctx = c.getContext("2d");
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.restore();
    hasInk.current = false;
    onChange(null);
  };

  return (
    <div>
      <canvas
        ref={ref}
        className="w-full h-40 border-2 border-dashed border-gray-300 rounded-lg bg-white touch-none"
        onMouseDown={start} onMouseMove={move} onMouseUp={end} onMouseLeave={end}
        onTouchStart={start} onTouchMove={move} onTouchEnd={end}
        aria-label={t("Signature")}
      />
      <button type="button" onClick={clear} className="mt-1 text-xs text-blue-600">{t("Clear signature")}</button>
    </div>
  );
}

/* ---------- photo input that opens the camera on phones ---------- */
function PhotoInput({ label, capture, file, onChange }) {
  const t = useT();
  const [preview, setPreview] = useState(null);
  useEffect(() => {
    if (!file) return setPreview(null);
    const u = URL.createObjectURL(file);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return (
    <label className="block border border-gray-200 rounded-xl p-3 cursor-pointer hover:border-blue-300">
      <span className="block text-sm font-medium text-gray-700 mb-2">{label}</span>
      {preview ? (
        <img src={preview} alt={label} className="w-full h-36 object-cover rounded-lg" />
      ) : (
        <div className="w-full h-36 rounded-lg bg-gray-50 flex items-center justify-center text-gray-400 text-sm">
          📷 {t("Take photo")}
        </div>
      )}
      <input type="file" accept="image/*" capture={capture} className="hidden"
        onChange={(e) => onChange(e.target.files[0] || null)} />
    </label>
  );
}

/** Engineer: record the device hand-over (or return). */
export default function CollectDevice() {
  const t = useT();
  const { taskId } = useParams();
  const [params] = useSearchParams();
  const kind = params.get("kind") === "return" ? "return" : "collection";
  const navigate = useNavigate();

  const [info, setInfo] = useState(null);
  // several devices in one proof: model number, IMEI and photo each.
  // The selfie, signature and location below are shared by all devices.
  const newDevice = () => ({ key: Math.random().toString(36).slice(2), model_number: "", imei: "", photo: null });
  const [devices, setDevices] = useState(() => [newDevice()]);
  const setDev = (key, k, v) => setDevices((list) => list.map((d) => (d.key === key ? { ...d, [k]: v } : d)));
  const addDevice = () => setDevices((list) => (list.length >= 20 ? list : [...list, newDevice()]));
  const removeDevice = (key) => setDevices((list) => (list.length > 1 ? list.filter((d) => d.key !== key) : list));
  const [f, setF] = useState({ signer_name: "" });
  const [photos, setPhotos] = useState({ selfie: null });
  const [signature, setSignature] = useState(null);
  const [pos, setPos] = useState(null);
  const [posError, setPosError] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  // device return after completion: the request the Super Admin unlocked, and how the devices go back
  const returnId = params.get("return");
  const [ret, setRet] = useState(null);
  const [delivery, setDelivery] = useState({ method: "", courier_company: "", tracking_number: "", receiver_name: "" });

  useEffect(() => {
    axios.get(`/api/tasks/${taskId}/proofs`, authHeaders())
      .then((r) => setInfo(r.data))
      .catch((err) => setError(t(errorText(err))));
    if (kind === "return" && returnId) {
      axios.get("/api/device-returns", authHeaders()).then((r) => {
        const found = (r.data || []).find((x) => String(x.id) === String(returnId));
        setRet(found || null);
        // the devices the engineer collected, filled in to save typing
        if (found?.devices?.length) {
          setDevices(found.devices.map((d) => ({ ...newDevice(), model_number: d.model_number || "", imei: d.imei || "" })));
        }
        if (found) setDelivery((v) => ({ ...v, receiver_name: found.contact_name || "" }));
      }).catch(() => {});
    }
    locate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId]);

  const locate = async () => {
    setPosError("");
    try {
      setPos(await getPosition());
    } catch (e) {
      setPosError(t(e.message));
    }
  };

  const lastRejected = info?.proofs?.find((p) => p.kind === kind && p.status === "rejected");
  const canSubmit = kind === "return"
    ? (!returnId || !ret || ["requested", "rejected"].includes(ret.status))
    : ["collection", "proof_rejected"].includes(info?.stage);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const seen = new Set();
    for (let i = 0; i < devices.length; i++) {
      const d = devices[i];
      const label = devices.length > 1 ? `${t("Device")} ${i + 1}: ` : "";
      const imei = d.imei.replace(/\s/g, "");
      if (!d.model_number.trim()) return setError(label + t("Model number is required"));
      if (!/^\d{14,17}$/.test(imei)) return setError(label + t("IMEI must be 14–17 digits"));
      if (seen.has(imei)) return setError(label + t("the same IMEI is entered twice"));
      seen.add(imei);
      if (!d.photo) return setError(label + t("Please take the device photo"));
    }
    if (!photos.selfie) return setError(t("Please take the device photo and your selfie"));
    if (!signature) return setError(t("Please ask the person handing over the device to sign"));
    if (!pos) return setError(t("Location is required. Please allow location access."));
    if (kind === "return") {
      if (!delivery.method) return setError(t("Please choose courier or by hand"));
      if (delivery.method === "courier" && !delivery.courier_company.trim()) return setError(t("Please enter the courier company"));
      if (delivery.method === "hand" && !delivery.receiver_name.trim()) return setError(t("Please enter who receives the devices"));
    }

    const fd = new FormData();
    fd.append("kind", kind);
    if (kind === "return") {
      if (returnId) fd.append("return_id", returnId);
      Object.entries(delivery).forEach(([k, v]) => v && fd.append(k, v.trim()));
    }
    devices.forEach((d) => {
      fd.append("model_number", d.model_number.trim());
      fd.append("imei", d.imei.replace(/\s/g, ""));
      fd.append("device_photo", d.photo);
    });
    fd.append("signer_name", f.signer_name.trim());
    fd.append("latitude", pos.latitude);
    fd.append("longitude", pos.longitude);
    if (pos.accuracy_m != null) fd.append("accuracy_m", pos.accuracy_m);
    fd.append("selfie", photos.selfie);
    fd.append("signature", signature, "signature.png");

    setSending(true);
    try {
      await axios.post(`/api/tasks/${taskId}/proof`, fd, authHeaders());
      setDone(true);
    } catch (err) {
      setError(t(errorText(err)));
    } finally {
      setSending(false);
    }
  };

  const input = "w-full px-3 py-2.5 rounded-lg bg-gray-50 border border-gray-300 text-sm focus:border-blue-500 focus:outline-none";

  if (done) {
    return (
      <div className="max-w-xl mx-auto bg-white rounded-2xl border border-gray-200 p-10 text-center shadow-sm">
        <div className="text-5xl mb-3">✅</div>
        <p className="font-semibold text-gray-900">{t("Proof submitted. Your member will check it.")}</p>
        <button onClick={() => navigate("/engineer-dashboard")} className="mt-6 px-6 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold">
          {t("Back to my tasks")}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">
          {kind === "return" ? t("Return device") : t("Collect device")}
        </h1>
        {info && (
          <p className="text-sm text-gray-500 mt-1">
            {t("Task")} #{taskId} · {t(STAGE_LABELS[info.stage] || info.stage)}
          </p>
        )}
      </div>

      {kind === "return" && ret && (
        <div className="text-sm bg-blue-50 border border-blue-200 text-blue-900 rounded-lg px-4 py-3" data-testid="return-to">
          <p className="font-semibold">{t("Return the devices to")}</p>
          <p>{ret.contact_name} · {ret.contact_mobile}</p>
          <p className="whitespace-pre-line">{ret.return_address}</p>
          {ret.note && <p className="mt-1 text-blue-800">{t("Note")}: {ret.note}</p>}
        </div>
      )}
      {kind === "return" && ret?.status === "rejected" && ret.review_note && (
        <div className="text-sm bg-amber-50 border border-amber-200 text-amber-800 rounded-lg px-4 py-3">
          <b>{t("Your last proof was rejected")}:</b> {ret.review_note}
        </div>
      )}

      {lastRejected && kind === "collection" && info?.stage === "proof_rejected" && (
        <div className="text-sm bg-amber-50 border border-amber-200 text-amber-800 rounded-lg px-4 py-3">
          <b>{t("Your last proof was rejected")}:</b> {lastRejected.review_note}
        </div>
      )}

      {info && !canSubmit ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 text-sm text-gray-600">
          {kind === "return" ? t("The return proof was already submitted") : t("Collection proof was already submitted for this task")}
        </div>
      ) : (
        <form onSubmit={submit} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4">
          {error && <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2">{error}</div>}

          {/* devices: one card per device */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-gray-800">
                {t("Devices")} <span className="text-gray-400 font-normal">({devices.length})</span>
              </p>
              <button type="button" onClick={addDevice} disabled={devices.length >= 20}
                className="px-3 py-1.5 rounded-lg border border-blue-300 text-blue-700 text-xs font-semibold hover:bg-blue-50 disabled:opacity-40">
                + {t("Add another device")}
              </button>
            </div>
            {devices.map((d, i) => (
              <div key={d.key} className="border border-gray-200 rounded-xl p-3 space-y-3 bg-gray-50/40">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-600">{t("Device")} {i + 1}</span>
                  {devices.length > 1 && (
                    <button type="button" onClick={() => removeDevice(d.key)} className="text-xs text-red-600 hover:underline">
                      {t("Remove")}
                    </button>
                  )}
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="space-y-3">
                    <label className="block">
                      <span className="block text-xs font-medium text-gray-600 mb-1">{t("Model number")} <span className="text-red-500">*</span></span>
                      <input className={input} value={d.model_number} onChange={(e) => setDev(d.key, "model_number", e.target.value)} required />
                    </label>
                    <label className="block">
                      <span className="block text-xs font-medium text-gray-600 mb-1">{t("IMEI")} <span className="text-red-500">*</span></span>
                      <input className={input} inputMode="numeric" value={d.imei} onChange={(e) => setDev(d.key, "imei", e.target.value)} required />
                      <span className="block text-[11px] text-gray-400 mt-1">{t("Dial *#06# on the phone to see it")}</span>
                    </label>
                  </div>
                  <PhotoInput label={t("Device photo")} capture="environment" file={d.photo}
                    onChange={(v) => setDev(d.key, "photo", v)} />
                </div>
              </div>
            ))}
          </div>

          <div className="border-t pt-4">
            <p className="text-sm font-semibold text-gray-800 mb-1">{t("For all devices")}</p>
            <p className="text-xs text-gray-500 mb-3">{t("One selfie, one signature and one location for the whole hand-over.")}</p>
            <div className="grid sm:grid-cols-2 gap-3">
              {/* live front camera only: no picture from the gallery */}
              <LiveSelfie label={t("Your selfie")} file={photos.selfie}
                onChange={(v) => setPhotos((p) => ({ ...p, selfie: v }))} />
            </div>
          </div>

          {kind === "return" && (
            <div className="space-y-3" data-testid="return-method">
              <span className="block text-xs font-medium text-gray-600">{t("How are the devices sent back?")}</span>
              <div className="flex gap-3">
                {[["courier", t("Via courier")], ["hand", t("By hand")]].map(([v, label]) => (
                  <label key={v} className={`flex-1 cursor-pointer rounded-lg border px-4 py-3 text-sm font-medium ${
                    delivery.method === v ? "border-blue-500 bg-blue-50 text-blue-800" : "border-gray-300 text-gray-700"}`}>
                    <input type="radio" name="method" value={v} className="mr-2" checked={delivery.method === v}
                      onChange={() => setDelivery({ ...delivery, method: v })} />
                    {label}
                  </label>
                ))}
              </div>
              {delivery.method === "courier" && (
                <div className="grid sm:grid-cols-2 gap-3">
                  <input className={input} placeholder={t("Courier company")} value={delivery.courier_company}
                    onChange={(e) => setDelivery({ ...delivery, courier_company: e.target.value })} />
                  <input className={input} placeholder={t("Tracking number (if you have it)")} value={delivery.tracking_number}
                    onChange={(e) => setDelivery({ ...delivery, tracking_number: e.target.value })} />
                </div>
              )}
              {delivery.method === "hand" && (
                <input className={input} placeholder={t("Name of the person receiving the devices")} value={delivery.receiver_name}
                  onChange={(e) => setDelivery({ ...delivery, receiver_name: e.target.value })} />
              )}
            </div>
          )}

          <label className="block">
            <span className="block text-xs font-medium text-gray-600 mb-1">{t("Name of person handing over the device")}</span>
            <input className={input} value={f.signer_name} onChange={(e) => setF({ ...f, signer_name: e.target.value })} required />
          </label>

          <div>
            <span className="block text-xs font-medium text-gray-600 mb-1">{t("Their signature")}</span>
            <SignaturePad onChange={setSignature} />
          </div>

          <div className="flex items-start justify-between text-sm bg-gray-50 rounded-lg px-4 py-3">
            {pos ? (
              <div className="flex-1 min-w-0 mr-3">
                <span className="text-emerald-700 block">📍 {t("Location captured")} ({pos.latitude.toFixed(5)}, {pos.longitude.toFixed(5)})</span>
                <LocationMap latitude={pos.latitude} longitude={pos.longitude} accuracy={pos.accuracy_m} height={180} className="mt-2" />
              </div>
            ) : (
              <span className="text-red-600">{posError || t("Getting your location...")}</span>
            )}
            <button type="button" onClick={locate} className="text-blue-600 text-xs font-medium">{t("Try again")}</button>
          </div>

          <button type="submit" disabled={sending}
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold">
            {sending ? t("Sending...") : t("Submit proof")}
          </button>
        </form>
      )}
    </div>
  );
}
