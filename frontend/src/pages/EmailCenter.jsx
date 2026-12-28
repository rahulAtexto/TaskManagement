import { useEffect, useState } from "react";
import axios from "axios";
import { useT } from "../i18n";
import { authHeaders, errorText } from "../utils/auth";

/** Super Admin: email settings, test email, on/off per email, sent-email log. */
const STATUS = {
  sent: "bg-emerald-100 text-emerald-700",
  console: "bg-gray-100 text-gray-600",
  queued: "bg-blue-100 text-blue-700",
  sending: "bg-blue-100 text-blue-700",
  failed: "bg-red-100 text-red-700",
};
const STATUS_LABEL = { sent: "Sent", console: "Not sent (test mode)", queued: "Waiting", sending: "Sending", failed: "Failed" };

export default function EmailCenter() {
  const t = useT();
  const [cfg, setCfg] = useState(null);
  const [logs, setLogs] = useState({ rows: [], total: 0, page: 1, page_size: 50 });
  const [filter, setFilter] = useState({ status: "", q: "", page: 1 });
  const [testTo, setTestTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(null);

  const loadCfg = () =>
    axios.get("/api/email/settings", authHeaders()).then((r) => setCfg(r.data)).catch((e) => setError(t(errorText(e))));
  const loadLogs = () =>
    axios.get("/api/email/logs", { ...authHeaders(), params: { ...filter, status: filter.status || undefined, q: filter.q || undefined } })
      .then((r) => setLogs(r.data)).catch((e) => setError(t(errorText(e))));

  useEffect(() => { loadCfg(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { loadLogs(); }, [filter]); // eslint-disable-line react-hooks/exhaustive-deps

  const flash = (m) => { setMsg(m); setError(""); setTimeout(() => setMsg(""), 4000); };

  const sendTest = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const r = await axios.post("/api/email/test", { to: testTo.trim() }, authHeaders());
      if (r.data.status === "failed") setError(`${t("Test email failed")}: ${r.data.error}`);
      else flash(r.data.status === "console"
        ? t("Test mode: nothing was sent. Set MAIL_PROVIDER in backend/.env to send real emails.")
        : t("Test email sent to {to}", { to: r.data.sent_to || testTo }));
      loadLogs();
    } catch (err) {
      setError(t(errorText(err)));
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (ev) => {
    try {
      await axios.put(`/api/email/settings/${ev.event}`, { enabled: !ev.enabled }, authHeaders());
      setCfg((c) => ({ ...c, events: c.events.map((x) => (x.event === ev.event ? { ...x, enabled: !x.enabled } : x)) }));
    } catch (err) {
      setError(t(errorText(err)));
    }
  };

  const resend = async (row) => {
    try {
      await axios.post(`/api/email/logs/${row.id}/resend`, {}, authHeaders());
      flash(t("Sending again to {to}", { to: row.to }));
      setTimeout(loadLogs, 2500);
    } catch (err) {
      setError(t(errorText(err)));
    }
  };

  const openPreview = async (row) => {
    try {
      const r = await axios.get(`/api/email/logs/${row.id}`, authHeaders());
      setPreview(r.data);
    } catch (err) {
      setError(t(errorText(err)));
    }
  };

  const when = (v) => (v ? new Date(v).toLocaleString() : "—");
  const input = "px-3 py-2 rounded-lg border border-gray-300 bg-gray-50 text-sm focus:border-blue-500 focus:outline-none";
  const pages = Math.max(1, Math.ceil(logs.total / logs.page_size));
  const testMode = cfg && cfg.provider === "console";

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">{t("Emails")}</h1>
        <p className="text-sm text-gray-500">{t("Automatic emails to customers: which ones are sent, a test email, and every email that went out.")}</p>
      </div>

      {msg && <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2">{msg}</div>}
      {error && <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2 break-words">{error}</div>}

      {cfg && (
        <div className="grid md:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-3">
            <p className="font-semibold text-gray-800">{t("Setup")}</p>
            <dl className="text-sm grid grid-cols-3 gap-y-2">
              <dt className="text-gray-500">{t("Sending with")}</dt>
              <dd className="col-span-2 font-medium" data-testid="provider">
                {{ ses: "Amazon SES", smtp: "SMTP server", console: t("Test mode (nothing is sent)") }[cfg.provider] || cfg.provider}
              </dd>
              <dt className="text-gray-500">{t("From")}</dt>
              <dd className="col-span-2">{cfg.mail_from}</dd>
              <dt className="text-gray-500">{t("Website link")}</dt>
              <dd className="col-span-2">{cfg.app_url}</dd>
            </dl>
            {testMode && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                {t("Test mode: emails are only written to the log below. Set MAIL_PROVIDER=ses (and the AWS keys) in backend/.env to send real emails.")}
              </p>
            )}
            {cfg.redirect_to && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                {t("Testing: every email goes to {to} instead of the customer (MAIL_REDIRECT_TO).", { to: cfg.redirect_to })}
              </p>
            )}
          </div>

          <form onSubmit={sendTest} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-3">
            <p className="font-semibold text-gray-800">{t("Send a test email")}</p>
            <p className="text-xs text-gray-500">{t("Checks that sending works. With Amazon SES in sandbox mode, the address must be verified in AWS first.")}</p>
            <div className="flex gap-2">
              <input type="email" required value={testTo} onChange={(e) => setTestTo(e.target.value)}
                placeholder="you@example.com" className={`${input} flex-1`} />
              <button disabled={busy} className="px-4 py-2 rounded-lg bg-red-600 disabled:bg-red-300 text-white text-sm font-semibold">
                {busy ? t("Sending...") : t("Send test")}
              </button>
            </div>
          </form>
        </div>
      )}

      {cfg && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm">
          <p className="px-5 pt-4 font-semibold text-gray-800">{t("Which emails are sent")}</p>
          <p className="px-5 text-xs text-gray-500 mb-3">{t("Switch an email off to stop sending it. The customer email is the one saved on the customer.")}</p>
          <div className="divide-y">
            {cfg.events.map((ev) => (
              <div key={ev.event} className="flex items-center gap-4 px-5 py-2.5" data-event={ev.event}>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900">{t(ev.label)}</p>
                  <p className="text-xs text-gray-500 truncate">{t("To")}: {ev.to.map((x) => t(x)).join(", ")} · {ev.subject}</p>
                </div>
                <button type="button" onClick={() => toggle(ev)} role="switch" aria-checked={ev.enabled}
                  className={`relative w-11 h-6 rounded-full transition ${ev.enabled ? "bg-emerald-500" : "bg-gray-300"}`}>
                  <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${ev.enabled ? "left-5" : "left-0.5"}`} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-2 px-5 pt-4 pb-3">
          <p className="font-semibold text-gray-800 mr-auto">{t("Sent emails")} <span className="text-gray-400 font-normal">({logs.total})</span></p>
          <input value={filter.q} onChange={(e) => setFilter({ ...filter, q: e.target.value, page: 1 })}
            placeholder={t("Search email or subject")} className={input} />
          <select value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value, page: 1 })} className={input}>
            <option value="">{t("All")}</option>
            {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}
          </select>
          <button type="button" onClick={loadLogs} className="px-3 py-2 rounded-lg border text-sm">{t("Refresh")}</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-2 text-left">{t("Time")}</th>
                <th className="px-4 py-2 text-left">{t("Email")}</th>
                <th className="px-4 py-2 text-left">{t("To")}</th>
                <th className="px-4 py-2 text-left">{t("Subject")}</th>
                <th className="px-4 py-2 text-left">{t("Status")}</th>
                <th className="px-4 py-2 text-right">{t("Actions")}</th>
              </tr>
            </thead>
            <tbody>
              {logs.rows.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-6 text-center text-gray-400">{t("No emails yet")}</td></tr>
              )}
              {logs.rows.map((r) => (
                <tr key={r.id} className="border-t align-top">
                  <td className="px-4 py-2 whitespace-nowrap text-gray-600">{when(r.sent_at || r.created_at)}</td>
                  <td className="px-4 py-2">{t(r.label)}</td>
                  <td className="px-4 py-2">{r.to}{r.sent_to && r.sent_to !== r.to && <span className="block text-xs text-amber-700">→ {r.sent_to}</span>}</td>
                  <td className="px-4 py-2">{r.subject}</td>
                  <td className="px-4 py-2">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${STATUS[r.status] || "bg-gray-100"}`}>{t(STATUS_LABEL[r.status] || r.status)}</span>
                    {r.status === "failed" && r.error && <span className="block text-xs text-red-600 mt-1 max-w-xs break-words">{r.error}</span>}
                    {r.attempts > 1 && <span className="block text-[11px] text-gray-400">{t("{n} tries", { n: r.attempts })}</span>}
                  </td>
                  <td className="px-4 py-2 text-right whitespace-nowrap">
                    <button onClick={() => openPreview(r)} className="px-2 py-1 text-xs rounded border mr-1">{t("View")}</button>
                    {(r.status === "failed" || r.status === "console") && (
                      <button onClick={() => resend(r)} className="px-2 py-1 text-xs rounded bg-red-600 text-white">{t("Send again")}</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="flex justify-end items-center gap-2 px-5 py-3 text-sm">
            <button disabled={filter.page <= 1} onClick={() => setFilter({ ...filter, page: filter.page - 1 })} className="px-3 py-1 border rounded disabled:opacity-40">‹</button>
            <span>{filter.page} / {pages}</span>
            <button disabled={filter.page >= pages} onClick={() => setFilter({ ...filter, page: filter.page + 1 })} className="px-3 py-1 border rounded disabled:opacity-40">›</button>
          </div>
        )}
      </div>

      {preview && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setPreview(null)}>
          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-3 px-5 py-3 border-b">
              <div className="flex-1 text-sm">
                <p className="font-semibold text-gray-900">{preview.subject}</p>
                <p className="text-gray-500">{t("To")}: {preview.to}</p>
              </div>
              <button onClick={() => setPreview(null)} className="text-gray-400 hover:text-gray-700 text-xl leading-none">×</button>
            </div>
            {/* the email as the customer sees it (sandboxed: nothing in it can run) */}
            <iframe title="email" sandbox="" srcDoc={preview.html} className="flex-1 min-h-[60vh] w-full border-0 rounded-b-2xl" />
          </div>
        </div>
      )}
    </div>
  );
}
