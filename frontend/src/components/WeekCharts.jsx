/*
  Weekly charts for the dashboards, from the server's real work times
  (GET /dashboard-stats?week=0|-1):
    - Task performance: tasks assigned and tasks completed per day
    - Hours worked: time engineers spent on subtasks per day
  Hovering a day shows the date, the totals, who worked how long and which
  projects were assigned or completed.
  Admin sees every task, a member his own tasks, an engineer his own work.
*/
import { useEffect, useState } from "react";
import axios from "axios";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip } from "recharts";
import { useT, useI18n } from "../i18n";
import { formatHours } from "../utils/duration";
import { isRedTheme } from "../utils/theme";

const dayTitle = (iso, lang) =>
  new Date(iso + "T00:00:00").toLocaleDateString(lang === "zh" ? "zh-CN" : "en-IN", {
    weekday: "short", day: "numeric", month: "short",
  });

const short = (items, max = 4) => {
  const list = [...new Set(items)];   // a project split between engineers is named once
  return list.length > max ? `${list.slice(0, max).join(", ")} +${list.length - max}` : list.join(", ");
};

function Box({ children }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-lg px-4 py-3 text-sm max-w-xs space-y-1">
      {children}
    </div>
  );
}

function PerformanceTip({ active, payload }) {
  const t = useT();
  const { lang } = useI18n();
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <Box>
      <p className="font-semibold text-gray-800">{dayTitle(d.date, lang)}</p>
      <p className="text-blue-700">
        {t("Assigned")}: <b>{d.assigned}</b>
        {d.assigned_projects.length > 0 && <span className="block text-xs text-gray-500">{short(d.assigned_projects)}</span>}
      </p>
      <p className="text-emerald-700">
        {t("Completed")}: <b>{d.completed}</b>
        {d.completed_projects.length > 0 && <span className="block text-xs text-gray-500">{short(d.completed_projects)}</span>}
      </p>
    </Box>
  );
}

function HoursTip({ active, payload }) {
  const t = useT();
  const { lang } = useI18n();
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <Box>
      <p className="font-semibold text-gray-800">{dayTitle(d.date, lang)}</p>
      <p className="text-blue-700">
        {t("Time worked")}: <b>{formatHours(d.hours, "0 min")}</b>
      </p>
      {d.subtasks > 0 && <p className="text-xs text-gray-500">{t("Subtasks worked on: {n}", { n: d.subtasks })}</p>}
      {d.engineers.length > 0 &&
        d.engineers.map((e) => (
          <p key={e.name} className="text-xs text-gray-700 flex justify-between gap-4">
            <span>{e.name}</span>
            <span className="font-medium">{formatHours(e.hours, "0 min")}</span>
          </p>
        ))}
    </Box>
  );
}

export default function WeekCharts({ engineer = false }) {
  const t = useT();
  const { lang } = useI18n();
  const lineColor = isRedTheme() ? "#dc2626" : "#2563eb";
  const [week, setWeek] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    setError("");
    axios
      .get(`/api/dashboard-stats?week=${week}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setData(res.data))
      .catch(() => setError(t("Could not load the charts")));
  }, [week, t]);

  const days = (data?.days || []).map((d) => ({ ...d, hours: Number(d.hours.toFixed(2)) }));
  const range = data ? `${dayTitle(data.week_start, lang)} – ${dayTitle(data.week_end, lang)}` : "";
  const weekName = week === 0 ? t("This week") : t("Last week");

  const toggle = (
    <div className="inline-flex bg-[#f3f6fb] rounded-xl border border-[#e5e7eb] p-1 text-sm">
      {[0, -1].map((w) => (
        <button
          key={w}
          onClick={() => setWeek(w)}
          className={`px-3 py-1 rounded-lg transition ${week === w ? "bg-white shadow text-blue-700 font-medium" : "text-gray-500"}`}
        >
          {w === 0 ? t("This week") : t("Last week")}
        </button>
      ))}
    </div>
  );

  if (error) return <div className="bg-white rounded-2xl border border-gray-200 p-6 text-red-600">{error}</div>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-6">
      {/* Task Performance */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <div className="flex items-start justify-between mb-5 gap-3 flex-wrap">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">{engineer ? t("Your Task Performance") : t("Task Performance")}</h2>
            <p className="text-xs text-gray-500 mt-1">{range}</p>
            <div className="flex items-center gap-4 mt-2">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-blue-600"></div>
                <span className="text-sm text-gray-500">
                  {t("Assigned Tasks")}: <b className="text-gray-800">{data?.total_assigned ?? 0}</b>
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-green-400"></div>
                <span className="text-sm text-gray-500">
                  {t("Completed Tasks")}: <b className="text-gray-800">{data?.total_completed ?? 0}</b>
                </span>
              </div>
            </div>
          </div>
          {toggle}
        </div>

        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={days} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#edf2f7" />
            <XAxis dataKey="label" tick={{ fill: "#9ca3af", fontSize: 12 }} tickLine={false} axisLine={false} />
            <YAxis allowDecimals={false} tick={{ fill: "#9ca3af", fontSize: 12 }} tickLine={false} axisLine={false} />
            <Tooltip content={<PerformanceTip />} />
            <Line type="monotone" dataKey="assigned" name="Assigned" stroke={lineColor} strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 6 }} />
            <Line type="monotone" dataKey="completed" name="Completed" stroke="#4ade80" strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 6 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Hours Worked */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-gray-800">{t("Hours Worked")}</h2>
          <p className="text-sm text-gray-500 mt-1">
            {engineer ? t("Your time on subtasks") : t("Total engineer work time")} · {range}
          </p>
        </div>

        <div className="mb-4">
          <h1 className="text-4xl font-semibold text-gray-900">{formatHours(data?.total_hours ?? 0, "0 min")}</h1>
          <p className="text-emerald-600 font-medium">{weekName}</p>
        </div>

        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={days}>
            <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#edf2f7" />
            <XAxis dataKey="label" tick={{ fill: "#9ca3af", fontSize: 12 }} tickLine={false} axisLine={false} />
            <YAxis tickFormatter={(v) => `${v}h`} tick={{ fill: "#9ca3af", fontSize: 12 }} tickLine={false} axisLine={false} />
            <Tooltip content={<HoursTip />} />
            <Line type="monotone" dataKey="hours" stroke={lineColor} strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
