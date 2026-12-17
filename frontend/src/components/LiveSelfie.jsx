/*
  Live selfie for the engineer's device proof.
  Opens the FRONT camera inside the page and takes the photo from the live
  video, so a picture from the gallery cannot be used. The photo is handed
  to the form as a JPEG file, like the other proof photos.
  Browsers allow the camera only on https:// pages or on localhost.
*/
import { useEffect, useRef, useState } from "react";
import { useT } from "../i18n";

export default function LiveSelfie({ label, file, onChange }) {
  const t = useT();
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    if (!file) return setPreview(null);
    const u = URL.createObjectURL(file);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  const stop = () => {
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
    setOpen(false);
  };
  useEffect(() => stop, []);   // turn the camera off when leaving the page

  useEffect(() => {
    if (open && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [open]);

  const start = async () => {
    setError("");
    if (!window.isSecureContext) {
      setError(t("The camera only works when the site is opened with https:// or as http://localhost. Please open it that way."));
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(t("This browser cannot open the camera. Please use Chrome, Edge or Safari."));
      return;
    }
    setStarting(true);
    try {
      let stream;
      try {
        // phones: the front camera
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      } catch (first) {
        if (first?.name === "NotAllowedError") throw first;
        // laptops and older webcams: any camera
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      streamRef.current = stream;
      setOpen(true);   // the effect below shows the stream once the <video> is on the page
    } catch (e) {
      const reasons = {
        NotAllowedError: t("Camera permission was refused. Click the camera icon in the address bar, choose Allow, then try again. On Windows also check Settings > Privacy & security > Camera."),
        NotFoundError: t("No camera was found on this device."),
        NotReadableError: t("The camera is being used by another app (for example Zoom, Teams or the Camera app). Close it and try again."),
        OverconstrainedError: t("This camera does not support the requested settings."),
      };
      setError(reasons[e?.name] || `${t("Could not open the front camera.")} (${e?.name || "Error"}: ${e?.message || ""})`);
    } finally {
      setStarting(false);
    }
  };

  const capture = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    const ctx = c.getContext("2d");
    // save it the way the engineer saw it (mirrored, like a mirror)
    ctx.translate(c.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(v, 0, 0, c.width, c.height);
    c.toBlob((blob) => {
      if (!blob) return;
      onChange(new File([blob], `selfie-${Date.now()}.jpg`, { type: "image/jpeg" }));
      stop();
    }, "image/jpeg", 0.9);
  };

  const retake = () => {
    onChange(null);
    start();
  };

  return (
    <div className="border border-gray-200 rounded-xl p-3">
      <span className="block text-sm font-medium text-gray-700 mb-2">{label}</span>

      {open ? (
        <div className="space-y-2">
          <video ref={videoRef} playsInline muted autoPlay
            className="w-full h-48 object-cover rounded-lg bg-black" style={{ transform: "scaleX(-1)" }} />
          <div className="flex gap-2">
            <button type="button" onClick={capture}
              className="flex-1 px-3 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold">
              📸 {t("Capture")}
            </button>
            <button type="button" onClick={stop}
              className="px-3 py-2 rounded-lg border border-gray-300 text-gray-600 text-sm">
              {t("Cancel")}
            </button>
          </div>
        </div>
      ) : preview ? (
        <div className="space-y-2">
          <img src={preview} alt={label} className="w-full h-36 object-cover rounded-lg" />
          <button type="button" onClick={retake} className="text-xs text-blue-600">{t("Retake selfie")}</button>
        </div>
      ) : (
        <button type="button" onClick={start} disabled={starting}
          className="w-full h-36 rounded-lg bg-gray-50 hover:bg-blue-50 flex flex-col items-center justify-center text-gray-500 text-sm disabled:opacity-60">
          <span className="text-2xl">🤳</span>
          {starting ? t("Opening camera...") : t("Open front camera")}
          <span className="text-[11px] text-gray-400 mt-1">{t("Live photo only, no upload")}</span>
        </button>
      )}

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}
