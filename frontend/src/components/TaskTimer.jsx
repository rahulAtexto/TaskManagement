/*
  Shared pieces for deadlines, the member's timer and the work status.
  Used by the Deadlines & Reviews page, the engineer's dashboard and the task screen.

  The server sends the timer as:
    { status: "running" | "paused" | "waiting" | "done", end: "…Z", remaining_seconds, overdue }
  "waiting": the time limit has not started yet. It counts only while the
  member's session is open (Start ... End in Manage Task); "paused" between sessions.
*/
import { useEffect, useState } from "react";
import { useT, useI18n } from "../i18n";

/** Re-render every `ms` so countdowns move. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/** Seconds left right now (negative = overdue). null when no timer. */
export function secondsLeft(timer, now = Date.now()) {
  if (!timer) return null;
  if (timer.status === "running" && timer.end) return Math.round((new Date(timer.end).getTime() - now) / 1000);
  return timer.remaining_seconds ?? 0;
}

export function useDuration() {
  const t = useT();
  return (secs) => {
    const s = Math.abs(Math.round(secs));
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (d > 0) return t("{d}d {h}h {m}m", { d, h, m });
    if (h > 0) return t("{h}h {m}m", { h, m });
    return t("{m}m {s}s", { m, s: sec });
  };
}

/** Coloured countdown pill. */
export function TimerBadge({ timer, className = "" }) {
  const t = useT();
  const now = useNow(1000);
  const fmt = useDuration();
  if (!timer) return <span className={`text-xs text-gray-400 ${className}`}>{t("No time limit")}</span>;

  const left = secondsLeft(timer, now);
  let cls = "bg-emerald-50 text-emerald-700 border-emerald-200";
  let text;
  if (timer.status === "done") {
    cls = "bg-gray-100 text-gray-600 border-gray-200";
    text = t("Timer stopped");
  } else if (timer.status === "waiting") {
    cls = "bg-sky-50 text-sky-700 border-sky-200";
    text = t("{x} · starts when the session is started", { x: fmt(left) });
  } else if (left < 0) {
    cls = "bg-red-50 text-red-700 border-red-200";
    text = t("Overdue by {x}", { x: fmt(left) });
  } else if (timer.status === "paused") {
    cls = "bg-gray-100 text-gray-700 border-gray-300";
    text = t("Paused · {x} left", { x: fmt(left) });
  } else {
    if (left < 3600) cls = "bg-amber-50 text-amber-700 border-amber-200";
    text = t("{x} left", { x: fmt(left) });
  }
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border ${cls} ${className}`}>
      ⏱ {text}
    </span>
  );
}

/** The customer's deadline, red once it has passed. */
/** Red notice for a project stopped because its deadline passed. */
export function OnHoldBanner({ hold, children }) {
  const t = useT();
  const { lang } = useI18n();
  if (!hold) return null;
  const d = new Date(hold.deadline + "T00:00:00").toLocaleDateString(lang === "zh" ? "zh-CN" : undefined);
  return (
    <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800" data-testid="on-hold-banner">
      <p className="font-semibold">⏸ {t("On hold: the deadline passed")}</p>
      <p>{t("The customer's deadline was {date}. No work can be done until the customer or the Super Admin sets a new deadline.", { date: d })}</p>
      {children}
    </div>
  );
}

export function CustomerDeadline({ date, was, onHold, className = "" }) {
  const t = useT();
  const { lang } = useI18n();
  if (!date) return <span className={`text-sm text-gray-400 ${className}`}>{t("No customer deadline")}</span>;
  const d = new Date(date + (date.length === 10 ? "T23:59:59" : ""));
  const late = d.getTime() < Date.now();
  return (
    <span className={`text-sm ${late ? "text-red-600 font-semibold" : "text-gray-700"} ${className}`}>
      {t("Customer deadline: {date}", { date: d.toLocaleDateString(lang === "zh" ? "zh-CN" : undefined) })}
      {late && ` · ${t("passed")}`}
      {onHold && (
        <span className="ml-1 inline-block px-2 py-0.5 rounded-full bg-red-600 text-white text-[11px] font-semibold align-middle">
          {t("On hold")}
        </span>
      )}
      {was && (
        <span className="block text-xs font-semibold text-amber-700">
          {t("Extended by customer (was {date})", {
            date: new Date(was + "T00:00:00").toLocaleDateString(lang === "zh" ? "zh-CN" : undefined),
          })}
        </span>
      )}
    </span>
  );
}

const STATUS = {
  not_started: ["Not started", "bg-gray-100 text-gray-700"],
  in_progress: ["In progress", "bg-blue-50 text-blue-700"],
  submitted: ["Waiting for review", "bg-purple-50 text-purple-700"],
  rework: ["Rework needed", "bg-orange-50 text-orange-700"],
  completed: ["Completed", "bg-emerald-50 text-emerald-700"],
};

export function WorkStatusBadge({ status, className = "" }) {
  const t = useT();
  const [label, cls] = STATUS[status] || STATUS.not_started;
  return <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${cls} ${className}`}>{t(label)}</span>;
}
