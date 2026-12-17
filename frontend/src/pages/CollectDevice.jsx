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
  const [f, setF] = useState({ model_number: "", imei: "", signer_name: "" });
  const [photos, setPhotos] = useState({ device_photo: null, selfie: null });
  const [signature, setSignature] = useState(null);
  const [pos, setPos] = useState(null);
  const [posError, setPosError] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    axios.get(`/api/tasks/${taskId}/proofs`, authHeaders())
      .then((r) => setInfo(r.data))
      .catch((err) => setError(t(errorText(err))));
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
  const canSubmit = kind === "return" || ["collection", "proof_rejected"].includes(info?.stage);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!/^\d{14,17}$/.test(f.imei.replace(/\s/g, ""))) return setError(t("IMEI must be 14–17 digits"));
    if (!photos.device_photo || !photos.selfie) return setError(t("Please take the device photo and your selfie"));
    if (!signature) return setError(t("Please ask the person handing over the device to sign"));
    if (!pos) return setError(t("Location is required. Please allow location access."));

    const fd = new FormData();
    fd.append("kind", kind);
    fd.append("model_number", f.model_number.trim());
    fd.append("imei", f.imei.replace(/\s/g, ""));
    fd.append("signer_name", f.signer_name.trim());
    fd.append("latitude", pos.latitude);
    fd.append("longitude", pos.longitude);
    if (pos.accuracy_m != null) fd.append("accuracy_m", pos.accuracy_m);
    fd.append("device_photo", photos.device_photo);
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

      {lastRejected && kind === "collection" && info?.stage === "proof_rejected" && (
        <div className="text-sm bg-amber-50 border border-amber-200 text-amber-800 rounded-lg px-4 py-3">
          <b>{t("Your last proof was rejected")}:</b> {lastRejected.review_note}
        </div>
      )}

      {info && !canSubmit ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 text-sm text-gray-600">
          {t("Collection proof was already submitted for this task")}
        </div>
      ) : (
        <form onSubmit={submit} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4">
          {error && <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2">{error}</div>}

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-gray-600 mb-1">{t("Model number")}</span>
              <input className={input} value={f.model_number} onChange={(e) => setF({ ...f, model_number: e.target.value })} required />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-gray-600 mb-1">{t("IMEI")}</span>
              <input className={input} inputMode="numeric" value={f.imei} onChange={(e) => setF({ ...f, imei: e.target.value })} required />
              <span className="block text-[11px] text-gray-400 mt-1">{t("Dial *#06# on the phone to see it")}</span>
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <PhotoInput label={t("Device photo")} capture="environment" file={photos.device_photo}
              onChange={(v) => setPhotos((p) => ({ ...p, device_photo: v }))} />
            {/* live front camera only: no picture from the gallery */}
            <LiveSelfie label={t("Your selfie")} file={photos.selfie}
              onChange={(v) => setPhotos((p) => ({ ...p, selfie: v }))} />
          </div>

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
