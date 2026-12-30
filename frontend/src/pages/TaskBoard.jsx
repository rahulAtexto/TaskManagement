import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useT, useI18n } from "../i18n";
import { authHeaders, errorText } from "../utils/auth";
import { TimerBadge, CustomerDeadline, WorkStatusBadge, secondsLeft } from "../components/TaskTimer";
import { DocumentsButton } from "../components/DocumentsModal";
import DeviceReturnsPanel from "../components/DeviceReturnsPanel";

// badge colours for the two approval stages
const STAGE_BADGE = {
  pending: ["Pending", "bg-amber-50 text-amber-700 border-amber-200"],
  approved: ["Approved", "bg-emerald-50 text-emerald-700 border-emerald-200"],
  rejected: ["Rejected", "bg-red-50 text-red-700 border-red-200"],
  locked: ["Locked", "bg-gray-100 text-gray-500 border-gray-200"],
  skipped: ["Skipped by Super Admin", "bg-gray-100 text-gray-600 border-gray-200"],
  none: ["Not submitted", "bg-gray-50 text-gray-400 border-gray-200"],
};
const REVIEW_LABEL = {
  none: ["In progress", "bg-blue-50 text-blue-700 border-blue-200"],
  submitted: ["Submitted", "bg-amber-50 text-amber-700 border-amber-200"],
  tionix_approved: ["Under review", "bg-amber-50 text-amber-700 border-amber-200"],
  tionix_rejected: ["Revision required", "bg-red-50 text-red-700 border-red-200"],
  admin_rejected: ["Revision required", "bg-red-50 text-red-700 border-red-200"],
  completed: ["Completed", "bg-emerald-50 text-emerald-700 border-emerald-200"],
};
function Pill({ map, value, prefix }) {
  const t = useT();
  const [label, cls] = map[value] || map.none;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-semibold ${cls}`}>
      {prefix && <span className="font-normal opacity-75">{t(prefix)}:</span>} {t(label)}
    </span>
  );
}

const ACTION_LABELS = {
  timer_start: "Timer started",
  timer_pause: "Timer paused",
  timer_resume: "Timer resumed",
  timer_extend: "More time given",
  timer_set: "New end set",
  proof_approved: "Device proof approved",
  completed: "Engineer marked completed",
  rework: "Sent back for rework",
  accepted: "Final approval by the Super Admin: completed",
  deadline_extended: "Deadline extended by customer",
  reassigned: "Engineer changed",
  member_changed: "Tionix member changed",
  member_approved: "Approved by the Tionix member",
  member_rejected: "Rejected by the Tionix member",
  admin_rejected: "Rejected by the Super Admin",
  documents_uploaded: "Documents uploaded",
  completion_cancelled: "Engineer cancelled 'I have completed'",
  handed_over: "Unfinished subtasks handed over",
};

/**
 * Deadlines & reviews (Super Admin and Tionix members).
 * Shows the customer's deadline and the member's timer for every task,
 * lets the member pause / resume / give more time / set a new end,
 * and accept the engineer's "I have completed" or send it back.
 */
/** Super Admin: set a new deadline right here, which takes the project off hold. */
function NewDeadline({ projectPk, onSaved }) {
  const t = useT();
  const [date, setDate] = useState("");
  const [err, setErr] = useState("");
  const today = new Date().toISOString().slice(0, 10);
  const save = async () => {
    setErr("");
    try {
      await axios.post(`/api/projects/${projectPk}/deadline`, { deadline: date }, authHeaders());
      onSaved(t("New deadline saved. The project is no longer on hold."));
    } catch (e) {
      setErr(t(errorText(e)));
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-2 pt-1" data-testid="new-deadline">
      <input type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)}
        className="px-2 py-1 border border-gray-300 rounded-md text-sm" />
      <button type="button" disabled={!date} onClick={save}
        className="px-3 py-1 rounded-md bg-red-600 disabled:bg-red-300 text-white text-xs font-semibold">
        {t("Set new deadline")}
      </button>
      {err && <span className="text-xs text-red-600">{err}</span>}
    </div>
  );
}

export default function TaskBoard() {
  const t = useT();
  const { lang } = useI18n();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const isSuper = localStorage.getItem("role") === "superadmin";
  const [error, setError] = useState("");
  // ?filter=review opens straight on "Waiting for review" (link from the dashboard)
  const [filter, setFilter] = useState(() => {
    const f = new URLSearchParams(window.location.search).get("filter");
    return ["all", "review", "late", "hold", "active", "completed"].includes(f) ? f : "all";
  });
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState({});      // task id → history list
  const [forms, setForms] = useState({});    // task id → {amount, unit, endAt, note, redo:[ids]}

  const load = async () => {
    try {
      const r = await axios.get("/api/task-board", authHeaders());
      setRows(r.data);
    } catch (err) {
      setError(t(errorText(err)));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const f = (id) => forms[id] || { amount: "", unit: "hours", endAt: "", note: "", redo: [] };
  const setF = (id, k, v) => setForms((p) => ({ ...p, [id]: { ...f(id), [k]: v } }));

  const done = (text) => { setError(""); setMsg(text); load(); };
  const fail = (err) => { setMsg(""); setError(t(errorText(err))); };

  const timer = async (task, action, extra = {}) => {
    try {
      await axios.post(`/api/tasks/${task.id}/timer`, { action, ...extra }, authHeaders());
      setForms((p) => ({ ...p, [task.id]: { ...f(task.id), amount: "", endAt: "" } }));
      done(t("Timer updated for {p}", { p: task.project_id }));
      if (open[task.id]) loadHistory(task.id);
    } catch (err) { fail(err); }
  };

  const withAmount = (task, action) => {
    const fo = f(task.id);
    if (!(parseFloat(fo.amount) > 0)) { setMsg(""); setError(t("Enter how many hours or days")); return; }
    timer(task, action, { amount: parseFloat(fo.amount), unit: fo.unit });
  };

  const setEnd = (task) => {
    const fo = f(task.id);
    if (!fo.endAt) { setMsg(""); setError(t("Please choose the new end date and time")); return; }
    timer(task, "set", { end_at: new Date(fo.endAt).toISOString() });
  };

  const review = async (task, decision) => {
    const fo = f(task.id);
    if (decision === "reject" && !fo.note.trim()) {
      setMsg(""); setError(t("Please say what must be corrected")); return;
    }
    try {
      await axios.post(`/api/tasks/${task.id}/completion-review`,
        { decision, note: fo.note, subtask_ids: fo.redo }, authHeaders());
      setForms((p) => ({ ...p, [task.id]: undefined }));
      const finalStep = task.my_review === "admin";
      done(decision === "approve"
        ? (finalStep ? t("Approved. The task is completed.") : t("Approved. Sent to the Super Admin for the final approval."))
        : t("Sent back to the engineer"));
      if (open[task.id]) loadHistory(task.id);
    } catch (err) { fail(err); }
  };

  const loadHistory = async (id) => {
    try {
      const r = await axios.get(`/api/tasks/${id}/overview`, authHeaders());
      setOpen((p) => ({ ...p, [id]: r.data.events }));
    } catch (err) { fail(err); }
  };
  const toggleHistory = (id) => {
    if (open[id]) setOpen((p) => ({ ...p, [id]: undefined }));
    else loadHistory(id);
  };

  const counts = useMemo(() => {
    const c = { all: rows.length, review: 0, late: 0, hold: 0, active: 0, completed: 0 };
    rows.forEach((r) => {
      if (r.my_review) c.review++;
      if (r.on_hold) c.hold++;
      if (r.work_status === "completed") c.completed++;
      else c.active++;
      const left = secondsLeft(r.timer);
      if (r.work_status !== "completed" && left !== null && left < 0) c.late++;
    });
    return c;
  }, [rows]);

  const shown = rows.filter((r) => {
    const q = search.trim().toLowerCase();
    if (q && !`${r.project_id} ${r.engineer_name || ""}`.toLowerCase().includes(q)) return false;
    if (filter === "review") return !!r.my_review;
    if (filter === "hold") return !!r.on_hold;
    if (filter === "late") { const l = secondsLeft(r.timer); return r.work_status !== "completed" && l !== null && l < 0; }
    if (filter === "active") return r.work_status !== "completed";
    if (filter === "completed") return r.work_status === "completed";
    return true;
  });

  const input = "px-2 py-1.5 border border-gray-300 rounded-md text-sm";
  const btn = "px-3 py-1.5 rounded-lg text-sm font-semibold";
  const tabs = [
    ["all", "All"], ["review", "Waiting for my approval"], ["late", "Overdue"], ["hold", "On hold"],
    ["active", "Not finished"], ["completed", "Completed"],
  ];
  const fmtTime = (iso) => (iso ? new Date(iso).toLocaleString(lang === "zh" ? "zh-CN" : undefined) : "");

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">{t("Deadlines & reviews")}</h1>
        <p className="text-sm text-gray-500">
          {t("Customer deadlines, the engineer's time limit, and tasks waiting for your check.")}
        </p>
      </div>

      <DeviceReturnsPanel isSuper={isSuper} />

      <div className="flex flex-wrap items-center gap-2">
        {tabs.map(([k, label]) => (
          <button key={k} onClick={() => setFilter(k)}
            className={`${btn} border ${filter === k ? "bg-blue-600 text-white border-blue-600" : "bg-white text-gray-700 border-gray-300"}`}>
            {t(label)} <span className="opacity-75">({counts[k]})</span>
          </button>
        ))}
        <input className={`${input} ml-auto w-56`} placeholder={t("Search project or engineer")}
          value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {msg && <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2">{msg}</div>}
      {error && <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2">{error}</div>}

      {!loading && shown.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center text-gray-500">{t("No tasks here.")}</div>
      )}

      {shown.map((task) => {
        const fo = f(task.id);
        const finished = task.work_status === "completed";
        const ts = task.timer?.status;
        return (
          <div key={task.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-4">
            {/* heading */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="font-semibold text-gray-900">
                  {t("Project")} {task.project_id}
                  <span className="ml-2 text-xs text-gray-500">{t("Task")} #{task.id}</span>
                </p>
                <p className="text-sm text-gray-500">
                  {t("Engineer")}: {task.engineer_name || "-"}
                  {task.member_name && <> · {t("Tionix member")}: {task.member_name}</>}
                </p>
                <CustomerDeadline date={task.customer_deadline} was={task.customer_deadline_was} onHold={!!task.on_hold} />
                {task.on_hold && isSuper && task.project_pk && (
                  <NewDeadline projectPk={task.project_pk} onSaved={(m) => { setMsg(m); load(); }} />
                )}
              </div>
              <div className="flex flex-col items-end gap-2">
                <WorkStatusBadge status={task.work_status} />
                <TimerBadge timer={task.timer} />
                <span className="text-xs text-gray-500">
                  {t("Subtasks done: {a} of {b}", { a: task.completed_subtasks, b: task.total_subtasks })}
                </span>
              </div>
            </div>

            {/* approval stages and the engineer's documents */}
            <div className="flex flex-wrap items-center gap-2 bg-gray-50 rounded-xl px-3 py-2">
              <DocumentsButton docs={task.engineer_documents} title={`${t("Documents")} · ${task.project_id}`} emptyText="No documents" />
              <span className="mx-1 text-gray-300">|</span>
              <Pill map={STAGE_BADGE} value={task.review?.member} prefix="Tionix review" />
              <Pill map={STAGE_BADGE} value={task.review?.admin} prefix="Admin review" />
              <Pill map={REVIEW_LABEL} value={task.review?.label} prefix="Status" />
            </div>

            {/* timer controls */}
            {!finished && (
              <div className="border-t pt-4 space-y-3">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t("Time limit")}</p>
                <div className="flex flex-wrap items-center gap-2">
                  {ts === "running" && (
                    <button onClick={() => timer(task, "pause")} className={`${btn} bg-gray-700 text-white`}>{t("Pause timer")}</button>
                  )}
                  {ts === "paused" && (
                    <button onClick={() => timer(task, "resume")} className={`${btn} bg-emerald-600 text-white`}>{t("Resume timer")}</button>
                  )}
                  <input type="number" min="0" step="any" className={`${input} w-24`} placeholder={t("e.g. 8")}
                    value={fo.amount} onChange={(e) => setF(task.id, "amount", e.target.value)} />
                  <select className={input} value={fo.unit} onChange={(e) => setF(task.id, "unit", e.target.value)}>
                    <option value="minutes">{t("Minutes")}</option>
                    <option value="hours">{t("Hours")}</option>
                    <option value="days">{t("Days")}</option>
                  </select>
                  {ts ? (
                    <button onClick={() => withAmount(task, "extend")} className={`${btn} bg-blue-600 text-white`}>{t("Give more time")}</button>
                  ) : (
                    <button onClick={() => withAmount(task, "start")} className={`${btn} bg-blue-600 text-white`}>{t("Start timer")}</button>
                  )}
                  <span className="mx-1 text-gray-300">|</span>
                  <input type="datetime-local" className={input} value={fo.endAt}
                    onChange={(e) => setF(task.id, "endAt", e.target.value)} />
                  <button onClick={() => setEnd(task)} className={`${btn} border border-blue-300 text-blue-700`}>{t("Set new end")}</button>
                </div>
              </div>
            )}

            {/* completion review: stage 1 Tionix member, stage 2 Super Admin */}
            {task.work_status === "submitted" && (
              <div className="border-t pt-4 space-y-3 bg-purple-50/40 -mx-5 px-5 pb-1">
                <p className="text-sm font-semibold text-purple-800">
                  {task.review?.label === "tionix_approved"
                    ? t("Approved by the Tionix member. Waiting for the Super Admin's final approval.")
                    : t("The engineer says the work is completed.")}
                  {task.completed_at && <span className="ml-2 font-normal text-gray-500">{fmtTime(task.completed_at)}</span>}
                </p>
                {task.completion_note && (
                  <p className="text-sm text-gray-700"><b>{t("Engineer's remarks")}:</b> {task.completion_note}</p>
                )}
                {task.review?.member === "approved" && (
                  <p className="text-sm text-gray-700">
                    <b>{t("Tionix member's comment")}:</b> {task.member_review_note || "—"}
                    {task.member_reviewed_by && <span className="text-gray-500"> · {task.member_reviewed_by} · {fmtTime(task.member_reviewed_at)}</span>}
                  </p>
                )}

                {task.my_review ? (
                  <>
                    {task.my_review === "admin" && task.review?.label === "submitted" && (
                      <p className="text-xs text-purple-800 bg-white/70 border border-purple-200 rounded-lg px-3 py-2">
                        {t("The Tionix member has not reviewed this yet. As Super Admin you can approve or reject it directly.")}
                      </p>
                    )}
                    <div>
                      <p className="text-xs text-gray-600 mb-1">{t("To send it back, you can tick subtasks to do again (optional):")}</p>
                      <div className="flex flex-wrap gap-2">
                        {task.subtasks.map((s) => {
                          const on = fo.redo.includes(s.id);
                          return (
                            <label key={s.id} className={`flex items-center gap-2 text-sm px-3 py-1.5 rounded-lg border cursor-pointer ${on ? "bg-orange-50 border-orange-400" : "bg-white border-gray-300"}`}>
                              <input type="checkbox" checked={on} className="accent-orange-600"
                                onChange={() => setF(task.id, "redo", on ? fo.redo.filter((x) => x !== s.id) : [...fo.redo, s.id])} />
                              {s.name} <span className="text-xs text-gray-400">({s.test_type})</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                    <textarea rows={2} className={`${input} w-full`}
                      placeholder={task.my_review === "admin" ? t("Admin remarks (needed to reject)") : t("Review comments (needed to reject)")}
                      value={fo.note} onChange={(e) => setF(task.id, "note", e.target.value)} />
                    <div className="flex flex-wrap gap-2 pb-3">
                      <button onClick={() => review(task, "approve")} className={`${btn} bg-emerald-600 text-white`}>
                        {task.my_review !== "admin" ? t("Approve and send to Super Admin")
                          : task.review?.label === "submitted" ? t("Approve directly: mark completed")
                          : t("Final approval: mark completed")}
                      </button>
                      <button onClick={() => review(task, "reject")} className={`${btn} border border-red-400 text-red-700`}>
                        {t("Reject and send back")}
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-gray-600 pb-3">
                    {task.review?.label === "submitted"
                      ? t("Waiting for the Tionix member's review. The Super Admin can approve after that.")
                      : t("Waiting for the Super Admin's final approval.")}
                  </p>
                )}
              </div>
            )}

            {task.work_status === "rework" && task.review_note && (
              <p className="text-sm text-red-700 bg-red-50 rounded-lg px-3 py-2">
                {task.review?.label === "admin_rejected" ? t("Rejected by the Super Admin") : t("Rejected by the Tionix member")}: {task.review_note}
                {task.subtasks.some((s) => s.rework) && <> · {task.subtasks.filter((s) => s.rework).map((s) => s.name).join(", ")}</>}
              </p>
            )}

            {finished && (task.member_review_note || task.admin_review_note) && (
              <div className="text-xs text-gray-600 space-y-0.5">
                {task.member_review_note && <p><b>{t("Tionix member's comment")}:</b> {task.member_review_note}</p>}
                {task.admin_review_note && <p><b>{t("Admin remarks")}:</b> {task.admin_review_note}</p>}
              </div>
            )}

            {/* history */}
            <div>
              <button onClick={() => toggleHistory(task.id)} className="text-xs text-blue-600 hover:underline">
                {open[task.id] ? t("Hide history") : t("Show history")}
              </button>
              {open[task.id] && (
                <ul className="mt-2 space-y-1 text-xs text-gray-600">
                  {open[task.id].length === 0 && <li>{t("Nothing yet.")}</li>}
                  {open[task.id].map((e, i) => (
                    <li key={i}>
                      <span className="text-gray-400">{fmtTime(e.at)}</span> · <b>{t(ACTION_LABELS[e.action] || e.action)}</b>
                      {e.detail && <> · {e.action === "timer_set" ? fmtTime(e.detail) : e.detail}</>}
                      {e.by && <> · {e.by}</>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
