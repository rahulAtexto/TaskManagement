import { useState, useEffect } from "react";
import axios from "axios";
import { usePopup } from "../utils/PopupContext";
import ChangeEngineerModal from "../components/ChangeEngineerModal";

function TaskManageList() {
  const [activeTab, setActiveTab] = useState("not-started"); // "not-started" | "in-progress" | "completed"
  const [notStartedTasks, setNotStartedTasks] = useState([]);
  const [inProgressTasks, setInProgressTasks] = useState([]);
  const [completedTasks, setCompletedTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [moving, setMoving] = useState(null);       // task in the "Change engineer" popup
  const canMove = ["superadmin", "member"].includes(localStorage.getItem("role"));
  const { showPopup } = usePopup();

  const token = localStorage.getItem("token");
  const authHeader = { headers: { Authorization: `Bearer ${token}` } };
  const BASE_URL = "/api";

  useEffect(() => {
    const loadData = async () => {
      if (!token) {
        showPopup("Please login first", { type: "error" });
        return;
      }

      setLoading(true);
      try {
        const res = await axios.get(`${BASE_URL}/tasks`, authHeader);
        const allTasks = res.data || [];

        // Categorize tasks based on status
        const notStarted = [];
        const inProgress = [];
        const completed = [];

        allTasks.forEach((task) => {
          if (task.is_completed === true || task.end_time) {
            completed.push(task);
          } else if (task.is_started === true || task.start_time || task.done_count > 0 || task.completion_status) {
            inProgress.push(task);
          } else {
            notStarted.push(task);
          }
        });

        setNotStartedTasks(notStarted);
        setInProgressTasks(inProgress);
        setCompletedTasks(completed);
      } catch (err) {
        console.error(err);
        showPopup("Failed to load tasks", { type: "error" });
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [token, reload]);

  return (
<div className="min-h-screen p-6 relative z-10">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header - Exact same style as UserList */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-6 shadow flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-semibold">Task Management</h2>
            <p className="text-sm opacity-90 mt-1">
              Monitor all tasks - Not Started, In Progress & Completed
            </p>
          </div>

          {/* Toggle on the right side - Premium look */}
          <div className="inline-flex bg-white/20 backdrop-blur-md rounded-2xl p-1 border border-white/30">
            <button
              onClick={() => setActiveTab("not-started")}
              className={`px-6 py-3 rounded-xl font-medium text-sm transition-all ${
                activeTab === "not-started" ? "bg-white text-blue-700 shadow" : "text-white hover:bg-white/30"
              }`}
            >
              Not Started
            </button>
            <button
              onClick={() => setActiveTab("in-progress")}
              className={`px-6 py-3 rounded-xl font-medium text-sm transition-all ${
                activeTab === "in-progress" ? "bg-white text-blue-700 shadow" : "text-white hover:bg-white/30"
              }`}
            >
              In Progress
            </button>
            <button
              onClick={() => setActiveTab("completed")}
              className={`px-6 py-3 rounded-xl font-medium text-sm transition-all ${
                activeTab === "completed" ? "bg-white text-blue-700 shadow" : "text-white hover:bg-white/30"
              }`}
            >
              Completed
            </button>
          </div>
        </div>

        {loading && (
          <div className="bg-white rounded-2xl p-12 text-center text-gray-500">
            Loading tasks...
          </div>
        )}

        {/* NOT STARTED */}
        {!loading && activeTab === "not-started" && (
          <div className="bg-white rounded-2xl shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-blue-50">
                  <tr>
                    <th className="px-6 py-4 text-left">#</th>
                    <th className="px-6 py-4 text-left">Project Title</th>
                    <th className="px-6 py-4 text-left">Engineer</th>
                    <th className="px-6 py-4 text-left">Tionix Member</th>
                    <th className="px-6 py-4 text-left">Project Type</th>
                    <th className="px-6 py-4 text-left">Rate</th>
                    <th className="px-6 py-4 text-center">Status</th>
                    <th className="px-6 py-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {notStartedTasks.length === 0 ? (
                    <tr><td colSpan="8" className="text-center py-12 text-gray-500">No tasks not started yet</td></tr>
                  ) : (
                    notStartedTasks.map((task, index) => (
                      <tr key={task.id} className="border-t hover:bg-blue-50/40">
                        <td className="px-6 py-4">{index + 1}</td>
                        <td className="px-6 py-4 font-medium">{task.project_id}</td>
                        <td className="px-6 py-4 font-medium">{task.engineer_name}</td>
                        <td className="px-6 py-4">{task.member_name || "-"}</td>
                        <td className="px-6 py-4">{task.project_type || "-"}</td>
                        <td className="px-6 py-4">₹ {task.test_rate || 0}</td>
                        <td className="px-6 py-4 text-center">
                          <span className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-xs font-medium">
                            NOT STARTED
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          {canMove && task.can_reassign && (
                            <button onClick={() => setMoving(task)}
                              className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs hover:bg-blue-700 whitespace-nowrap">
                              Change engineer
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* IN PROGRESS */}
        {!loading && activeTab === "in-progress" && (
          <div className="bg-white rounded-2xl shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-blue-50">
                  <tr>
                    <th className="px-6 py-4 text-left">#</th>
                    <th className="px-6 py-4 text-left">Project Title</th>
                    <th className="px-6 py-4 text-left">Engineer</th>
                    <th className="px-6 py-4 text-left">Tionix Member</th>
                    <th className="px-6 py-4 text-left">Project Type</th>
                    <th className="px-6 py-4 text-left">Rate</th>
                    <th className="px-6 py-4 text-center">Status</th>
                    <th className="px-6 py-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {inProgressTasks.length === 0 ? (
                    <tr><td colSpan="8" className="text-center py-12 text-gray-500">No tasks in progress</td></tr>
                  ) : (
                    inProgressTasks.map((task, index) => (
                      <tr key={task.id} className="border-t hover:bg-blue-50/40">
                        <td className="px-6 py-4">{index + 1}</td>
                        <td className="px-6 py-4 font-medium">{task.project_id}</td>
                        <td className="px-6 py-4 font-medium">{task.engineer_name}</td>
                        <td className="px-6 py-4">{task.member_name || "-"}</td>
                        <td className="px-6 py-4">{task.project_type || "-"}</td>
                        <td className="px-6 py-4">₹ {task.test_rate || 0}</td>
                        <td className="px-6 py-4 text-center">
                          <span className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-xs font-medium">
                            IN PROGRESS
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          {canMove && task.can_reassign && (
                            <button onClick={() => setMoving(task)}
                              className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs hover:bg-blue-700 whitespace-nowrap">
                              Change engineer
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* COMPLETED */}
        {!loading && activeTab === "completed" && (
          <div className="bg-white rounded-2xl shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-blue-50">
                  <tr>
                    <th className="px-6 py-4 text-left">#</th>
                    <th className="px-6 py-4 text-left">Project Title</th>
                    <th className="px-6 py-4 text-left">Engineer</th>
                    <th className="px-6 py-4 text-left">Tionix Member</th>
                    <th className="px-6 py-4 text-left">Project Type</th>
                    <th className="px-6 py-4 text-left">Rate</th>
                    <th className="px-6 py-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {completedTasks.length === 0 ? (
                    <tr><td colSpan="7" className="text-center py-12 text-gray-500">No completed tasks yet</td></tr>
                  ) : (
                    completedTasks.map((task, index) => (
                      <tr key={task.id} className="border-t hover:bg-blue-50/40">
                        <td className="px-6 py-4">{index + 1}</td>
                        <td className="px-6 py-4 font-medium">{task.project_id}</td>
                        <td className="px-6 py-4 font-medium">{task.engineer_name}</td>
                        <td className="px-6 py-4">{task.member_name || "-"}</td>
                        <td className="px-6 py-4">{task.project_type || "-"}</td>
                        <td className="px-6 py-4">₹ {task.test_rate || 0}</td>
                        <td className="px-6 py-4 text-center">
                          <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-medium">
                            COMPLETED
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {moving && (
        <ChangeEngineerModal
          task={moving}
          onClose={() => setMoving(null)}
          onDone={() => { setMoving(null); setReload((n) => n + 1); }}
        />
      )}
    </div>
  );
}

export default TaskManageList;