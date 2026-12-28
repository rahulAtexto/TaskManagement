import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { useT, useI18n } from "../i18n";
import { authHeaders, errorText } from "../utils/auth";

/** Files are private: fetch them with the login token, then save. */
export async function openDocument(doc) {
  const res = await axios.get(`${doc.url}?download=true`, { ...authHeaders(), responseType: "blob" });
  const blobUrl = URL.createObjectURL(res.data);
  const a = document.createElement("a");
  a.href = blobUrl;
  a.download = doc.name || "document";
  document.body.appendChild(a);
  a.click();
  a.remove();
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

const MIME = {
  pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png",
  csv: "text/csv",
};
// shown inside a sandboxed frame: no scripts from the file can run
const FRAME_CSS = `<style>
  body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-size:14px;color:#111827;margin:16px;line-height:1.5}
  table{border-collapse:collapse;font-size:13px} td,th{border:1px solid #d1d5db;padding:4px 8px;vertical-align:top}
  tr:nth-child(even) td{background:#f9fafb} img{max-width:100%} h1,h2,h3{line-height:1.25}
</style>`;

/** Fetch a private file and turn it into something the page can show. */
async function loadPreview(doc) {
  const ext = (doc.name || "").split(".").pop().toLowerCase();
  const res = await axios.get(doc.url, { ...authHeaders(), responseType: "arraybuffer" });
  const buf = res.data;
  if (ext === "pdf") {
    return { kind: "pdf", data: buf };       // drawn by pdf.js, not the browser's viewer
  }
  if (["jpg", "jpeg", "png"].includes(ext)) {
    const url = URL.createObjectURL(new Blob([buf], { type: MIME[ext] }));
    return { kind: "image", url };
  }
  if (ext === "docx") {
    const mammoth = await import("mammoth/mammoth.browser");
    const out = await mammoth.convertToHtml({ arrayBuffer: buf });
    return { kind: "html", sheets: [{ name: "", html: FRAME_CSS + (out.value || "<p>(empty document)</p>") }] };
  }
  if (["xlsx", "xls", "csv"].includes(ext)) {
    const XLSX = await import("xlsx");
    const wb = XLSX.read(new Uint8Array(buf), { type: "array" });
    const sheets = wb.SheetNames.map((name) => ({
      name, html: FRAME_CSS + XLSX.utils.sheet_to_html(wb.Sheets[name], { header: "", footer: "" }),
    }));
    return { kind: "html", sheets };
  }
  return { kind: "none" };
}

/** Draws every page of a PDF on canvases inside the page (works in every browser). */
function PdfView({ data }) {
  const t = useT();
  const box = useRef(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let cancelled = false, pdf = null;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist/webpack");
        // isEvalSupported: false keeps fonts in a PDF from running code
        pdf = await pdfjs.getDocument({ data: new Uint8Array(data.slice(0)), isEvalSupported: false }).promise;
        const el = box.current;
        if (!el) return;
        el.innerHTML = "";
        const width = Math.min(el.clientWidth - 32, 1000);
        for (let n = 1; n <= pdf.numPages && !cancelled; n++) {
          const page = await pdf.getPage(n);
          const base = page.getViewport({ scale: 1 });
          const scale = width / base.width;
          const vp = page.getViewport({ scale: scale * (window.devicePixelRatio || 1) });
          const canvas = document.createElement("canvas");
          canvas.width = vp.width;
          canvas.height = vp.height;
          canvas.style.width = `${base.width * scale}px`;
          canvas.className = "block mx-auto my-4 bg-white shadow";
          el.appendChild(canvas);
          await page.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise;
        }
      } catch (e) {
        if (!cancelled) setErr(t("Could not open the file"));
      }
    })();
    return () => { cancelled = true; if (pdf) pdf.destroy(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);
  return (
    <div className="h-full">
      {err && <p className="p-10 text-center text-red-600 text-sm">{err}</p>}
      <div ref={box} data-testid="pdf-pages" className="px-4" />
    </div>
  );
}

function Viewer({ doc, onBack, onDownload }) {
  const t = useT();
  const [state, setState] = useState({ loading: true });
  const [sheet, setSheet] = useState(0);
  useEffect(() => {
    let alive = true, made = null;
    loadPreview(doc)
      .then((p) => { made = p.url; if (alive) setState({ loading: false, ...p }); })
      .catch((err) => alive && setState({ loading: false, kind: "error", error: errorText(err, "Could not open the file") }));
    return () => { alive = false; if (made) URL.revokeObjectURL(made); };
  }, [doc]);

  return (
    <div className="flex flex-col h-[75vh]">
      <div className="px-5 py-3 border-b flex items-center gap-3">
        <button onClick={onBack} className="text-sm text-blue-600 hover:underline">← {t("All documents")}</button>
        <p className="flex-1 min-w-0 text-sm font-medium text-gray-900 truncate" title={doc.name}>{doc.name}</p>
        <button onClick={onDownload} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700">
          {t("Download")}
        </button>
      </div>
      {state.kind === "html" && state.sheets.length > 1 && (
        <div className="px-5 pt-2 flex flex-wrap gap-1 border-b">
          {state.sheets.map((sh, i) => (
            <button key={i} onClick={() => setSheet(i)}
              className={`px-3 py-1 text-xs rounded-t-md border border-b-0 ${i === sheet ? "bg-white font-semibold text-gray-900" : "bg-gray-100 text-gray-500"}`}>
              {sh.name}
            </button>
          ))}
        </div>
      )}
      <div className="flex-1 bg-gray-100 overflow-auto">
        {state.loading && <p className="p-10 text-center text-gray-500 text-sm">{t("Loading preview...")}</p>}
        {state.kind === "pdf" && <PdfView data={state.data} />}
        {state.kind === "image" && (
          <div className="p-4 flex justify-center"><img src={state.url} alt={doc.name} className="max-w-full h-auto shadow rounded" /></div>
        )}
        {state.kind === "html" && (
          <iframe title={doc.name} sandbox="" srcDoc={state.sheets[sheet]?.html} className="w-full h-full border-0 bg-white" />
        )}
        {state.kind === "none" && (
          <p className="p-10 text-center text-gray-600 text-sm">
            {t("Preview is not available for this file type. Please download it.")}
          </p>
        )}
        {state.kind === "error" && <p className="p-10 text-center text-red-600 text-sm">{t(state.error)}</p>}
      </div>
    </div>
  );
}

export default function DocumentsModal({ docs, title, onClose }) {
  const t = useT();
  const { lang } = useI18n();
  const [error, setError] = useState("");
  const [viewing, setViewing] = useState(null);
  const fmt = (iso) => (iso ? new Date(iso).toLocaleString(lang === "zh" ? "zh-CN" : undefined) : "");
  const download = async (d) => {
    setError("");
    try {
      await openDocument(d, true);
    } catch (err) {
      setError(t(errorText(err, "Could not open the file")));
    }
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className={`bg-white rounded-2xl shadow-xl w-full ${viewing ? "max-w-5xl" : "max-w-2xl"} max-h-[90vh] overflow-hidden flex flex-col`}
        onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">
            {title || t("Documents")} <span className="text-gray-400 font-normal">({docs.length})</span>
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 text-xl leading-none">×</button>
        </div>
        {error && <div className="mx-5 mt-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
        {viewing ? (
          <Viewer doc={viewing} onBack={() => setViewing(null)} onDownload={() => download(viewing)} />
        ) : (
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
                <button onClick={() => setViewing(d)} className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                  {t("Preview")}
                </button>
                <button onClick={() => download(d)} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700">
                  {t("Download")}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
