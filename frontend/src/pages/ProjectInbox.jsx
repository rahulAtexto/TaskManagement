import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useT } from "../i18n";
import { authHeaders, errorText } from "../utils/auth";
import AdminTag from "../components/AdminTag";
import { useNavigate } from "react-router-dom";

/** Super Admin: every customer project, and which Tionix member handles it. */
export default function ProjectInbox() {
  const t = useT();
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [members, setMembers] = useState([]);
  const [pick, setPick] = useState({});
  const [onlyNew, setOnlyNew] = useState(true);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const [p, m] = await Promise.all([
        axios.get("/api/project-inbox", authHeaders()),
        axios.get("/api/members", authHeaders()),
      ]);
      setRows(p.data);
      setMembers(m.data);
    } catch (err) {
      setError(t(errorText(err)));
    }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  const give = async (row) => {
    setMsg(""); setError("");
    const memberId = Number(pick[row.id] || row.member_id);
    if (!memberId) return;
    try {
      await axios.post(`/api/projects/${row.id}/member`, { member_id: memberId }, authHeaders());
      setMsg(t("Project given to member"));
      load();
    } catch (err) {
      setError(t(errorText(err)));
    }
  };

  const shown = useMemo(() => rows.filter((r) => (onlyNew ? !r.member_id : true)), [rows, onlyNew]);

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">{t("Project inbox")}</h1>
          <p className="text-sm text-gray-500">{t("Give each customer project to a Tionix member. Only that member will see it.")}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setOnlyNew(true)}
            className={`px-4 py-2 rounded-xl text-sm font-medium ${onlyNew ? "bg-blue-600 text-white" : "bg-white border border-gray-300"}`}>
            {t("Not given yet")} ({rows.filter((r) => !r.member_id).length})
          </button>
          <button onClick={() => setOnlyNew(false)}
            className={`px-4 py-2 rounded-xl text-sm font-medium ${!onlyNew ? "bg-blue-600 text-white" : "bg-white border border-gray-300"}`}>
            {t("All projects")} ({rows.length})
          </button>
        </div>
      </div>

      {msg && <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2">{msg}</div>}
      {error && <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2">{error}</div>}

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-500">
            <tr>
              <th className="px-4 py-3">{t("Project Title")}</th>
              <th className="px-4 py-3">{t("Customer")}</th>
              <th className="px-4 py-3">{t("Type")}</th>
              <th className="px-4 py-3">{t("Place")}</th>
              <th className="px-4 py-3">{t("Dates")}</th>
              <th className="px-4 py-3">{t("Tionix member")}</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-gray-500">{t("Nothing here.")}</td></tr>
            )}
            {shown.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="px-4 py-3 font-medium text-gray-900">
                  {r.project_id}
                  {r.created_by_admin && <AdminTag className="ml-2" />}
                </td>
                <td className="px-4 py-3">{r.client_name}</td>
                <td className="px-4 py-3">{r.project_type}</td>
                <td className="px-4 py-3">{[r.city, r.country].filter(Boolean).join(", ") || "—"}</td>
                <td className="px-4 py-3 whitespace-nowrap">{r.start_date || "—"} → {r.deadline || "—"}</td>
                <td className="px-4 py-3">
                  <select className="px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                    value={pick[r.id] ?? r.member_id ?? ""} onChange={(e) => setPick((p) => ({ ...p, [r.id]: e.target.value }))}>
                    <option value="">{t("Choose member")}</option>
                    {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <button onClick={() => give(r)} disabled={!(pick[r.id] || r.member_id)}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 disabled:bg-blue-300 text-white text-xs font-semibold">
                    {r.member_id ? t("Save") : t("Give to member")}
                  </button>
                  <button onClick={() => navigate(`/edit-project/${r.id}`)}
                    className="ml-2 px-3 py-1.5 rounded-lg border border-blue-300 text-blue-700 hover:bg-blue-50 text-xs font-semibold">
                    ✏️ {t("Edit")}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
