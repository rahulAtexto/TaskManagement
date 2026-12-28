import { useState } from "react";
import axios from "axios";
import { useT, useI18n } from "../i18n";
import { authHeaders, errorText } from "../utils/auth";

/** Files are private: fetch them with the login token, then open or save. */
export async function openDocument(doc, download = false) {
  const url = `${doc.url}${download ? "?download=true" : ""}`;
  // open the tab now (inside the click), so the browser doesn't block it
  const tab = download ? null : window.open("", "_blank");
  let res;
  try {
    res = await axios.get(url, { ...authHeaders(), responseType: "blob" });
  } catch (err) {
    if (tab) tab.close();
    throw err;
  }
  const blobUrl = URL.createObjectURL(res.data);
  if (download) {
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = doc.name || "document";
    document.body.appendChild(a);
    a.click();
    a.remove();
  } else if (tab) {
    tab.location.href = blobUrl;
  } else {
    window.open(blobUrl, "_blank");
  }
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
}

const sizeText = (b) => {
  if (!b && b !== 0) return "";
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} KB`;
  return `${(b / 1024 / 1024).toFixed(1)} MB`;
};

/** Small button "📄 Documents (3)"; click opens the list. */
export function DocumentsButton({ docs, title, emptyText }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const n = (docs || []).length;
  if (!n) return <span className="text-xs text-gray-400">{emptyText ? t(emptyText) : "—"}</span>;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 whitespace-nowrap px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100">
        📄 {t("Documents")} ({n})
      </button>
      {open && <DocumentsModal docs={docs} title={title} onClose={() => setOpen(false)} />}
    </>
  );
}

export default function DocumentsModal({ docs, title, onClose }) {
  const t = useT();
  const { lang } = useI18n();
  const [error, setError] = useState("");
  const fmt = (iso) => (iso ? new Date(iso).toLocaleString(lang === "zh" ? "zh-CN" : undefined) : "");
  const act = async (d, download) => {
    setError("");
    try {
      await openDocument(d, download);
    } catch (err) {
      setError(t(errorText(err, "Could not open the file")));
    }
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">
            {title || t("Documents")} <span className="text-gray-400 font-normal">({docs.length})</span>
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 text-xl leading-none">×</button>
        </div>
        {error && <div className="mx-5 mt-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
        <ul className="divide-y overflow-y-auto">
          {docs.map((d) => (
            <li key={d.id} className="px-5 py-3 flex items-center gap-3">
              <span className="shrink-0 w-12 text-center text-[11px] font-bold rounded-md bg-gray-100 text-gray-600 py-1">{d.type}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-900 truncate" title={d.name}>{d.name}</p>
                <p className="text-xs text-gray-500">
                  {fmt(d.uploaded_at)}{d.size_bytes != null && ` · ${sizeText(d.size_bytes)}`}
                  {d.engineer_name && ` · ${d.engineer_name}`}
                </p>
              </div>
              <button onClick={() => act(d, false)} className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                {t("Preview")}
              </button>
              <button onClick={() => act(d, true)} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700">
                {t("Download")}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
