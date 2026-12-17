import { useT } from "../i18n";

/**
 * Shows where a proof was captured.
 * With REACT_APP_GOOGLE_MAPS_API_KEY set in frontend/.env, a Google map with a
 * pin is shown on the page (needs the "Maps Embed API" enabled for that key).
 * Without a key, only the "Open in Google Maps" link is shown.
 * The key is read when the site is built/started, so rebuild after changing it.
 */
const KEY = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;

export default function LocationMap({ latitude, longitude, accuracy, height = 220, className = "" }) {
  const t = useT();
  if (latitude == null || longitude == null) return null;
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;

  const where = `${lat},${lng}`;
  const openUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}`;

  return (
    <div className={`space-y-2 ${className}`}>
      {KEY && (
        <iframe
          title={t("Location on map")}
          className="w-full rounded-lg border"
          style={{ height }}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          src={`https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(KEY)}&q=${encodeURIComponent(where)}&zoom=16`}
          allowFullScreen
        />
      )}
      <a className="text-sm text-blue-600 hover:underline" target="_blank" rel="noreferrer" href={openUrl}>
        📍 {lat.toFixed(5)}, {lng.toFixed(5)}
        {accuracy ? ` (±${Math.round(accuracy)} m)` : ""} · {t("Open in Google Maps")}
      </a>
    </div>
  );
}
