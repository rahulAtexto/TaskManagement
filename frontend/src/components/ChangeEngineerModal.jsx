import { useEffect, useState } from "react";
import axios from "axios";
import { usePopup } from "../utils/PopupContext";

/**
 * "Change engineer" popup, used on Task Assign List and Manage Task List.
 * task needs: id, project_id, engineer_id, engineer_name, done_count,
 * subtask_count and the return_* fields.
 * Only for a task that has not started: the whole task moves.
 */
export default function ChangeEngineerModal({ task, onClose, onDone }) {
  const { showPopup } = usePopup();
  const authHeader = { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } };
  const [form, setForm] = useState({
    engineer_id: "",
    return_mode: task.return_mode || "",
    return_address: task.return_address || "",
    return_contact: task.return_contact || "",
    return_mobile: task.return_mobile || "",
    return_email: task.return_email || "",
  });
  const isSuper = localStorage.getItem("role") === "superadmin";
  const [members, setMembers] = useState([]);
  const [memberId, setMemberId] = useState(task.member_id ? String(task.member_id) : "");
  const [engineers, setEngineers] = useState([]);
  const [busy, setBusy] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      axios.get("/api/users", authHeader),
      axios.get("/api/engineer-availability", authHeader),
    ])
      .then(([u, b]) => {
        setEngineers((u.data || []).filter((x) => x.user_type === "engineer" && x.is_active));
        setBusy(b.data?.busy || {});
      })
      .catch(() => showPopup("Failed to load engineers", { type: "error" }));
    if (isSuper) {
      axios.get("/api/members", authHeader).then((r) => setMembers(r.data || [])).catch(() => setMembers([]));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async () => {
    const memberChanged = isSuper && memberId && Number(memberId) !== task.member_id;
    if (!form.engineer_id && !memberChanged) {
      showPopup(isSuper ? "Please choose a new engineer or a new Tionix member" : "Please choose the new engineer", { type: "error" });
      return;
    }
    setSaving(true);
    try {
      const res = await axios.post(`/api/tasks/${task.id}/reassign`,
        {
          ...form,
          engineer_id: form.engineer_id ? Number(form.engineer_id) : null,
          member_id: memberChanged ? Number(memberId) : null,
        }, authHeader);
      showPopup(res.data?.message || "Engineer changed", { type: "success" });
      onDone && onDone(res.data);
    } catch (err) {
      showPopup(err.response?.data?.detail || "Could not change the engineer", { type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const input = "w-full bg-gray-50 border px-3 py-2 rounded-lg";

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-semibold">{isSuper ? "Change engineer / member" : "Change engineer"}</h2>
        <p className="text-sm text-gray-600">
          <span translate="no">{task.project_id}</span> — now with <b translate="no">{task.engineer_name}</b>
        </p>
        <div className="text-sm rounded-lg px-3 py-2 bg-blue-50 text-blue-800">
          The task has not started, so it can move to a new engineer, and the billing goes to him.
          {" "}The new engineer collects the device first, unless he already did on this project.
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {isSuper ? "New engineer (leave empty to keep the same engineer)" : "New engineer *"}
          </label>
          <select value={form.engineer_id} onChange={(e) => setForm({ ...form, engineer_id: e.target.value })} className={input}>
            <option value="">Select Engineer</option>
            {engineers.filter((e) => e.id !== task.engineer_id).map((e) => {
              const b = busy[String(e.id)];
              return (
                <option key={e.id} value={e.id} disabled={b !== undefined}>
                  {b !== undefined ? `${e.name} (🔒 ${b})` : e.name}
                </option>
              );
            })}
          </select>
        </div>

        {isSuper && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tionix member</label>
            <select value={memberId} onChange={(e) => setMemberId(e.target.value)} className={input}>
              <option value="">Choose member</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
            <p className="text-xs text-gray-500 mt-1">Only the Super Admin can change the member who manages this task.</p>
          </div>
        )}

        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">Return Details</label>
          <select value={form.return_mode} onChange={(e) => setForm({ ...form, return_mode: e.target.value })} className={input}>
            <option value="">Return Mode</option>
            <option value="By Hand">By Hand</option>
            <option value="Courier">Courier</option>
          </select>
          {[["return_address", "Address"], ["return_contact", "Contact Person Name"],
            ["return_mobile", "Mobile Number"], ["return_email", "Email"]].map(([k, ph]) => (
            <input key={k} placeholder={ph} value={form[k]}
              onChange={(e) => setForm({ ...form, [k]: e.target.value })} className={input} />
          ))}
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button onClick={onClose} className="px-5 py-2 bg-gray-300 rounded-lg hover:bg-gray-400">Cancel</button>
          <button onClick={save} disabled={saving}
            className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
