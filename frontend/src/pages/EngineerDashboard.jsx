// import React, { useState, useEffect } from "react";
// import axios from "axios";
// import { useNavigate } from "react-router-dom";

// const EngineerDashboard = () => {
//   const [tasks, setTasks] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");
//   const [showCompleted, setShowCompleted] = useState(false);

//   const navigate = useNavigate();

//   const fetchMyTasks = async () => {
//     try {
//       const token = localStorage.getItem("token");
//       const res = await axios.get("http://localhost:8000/api/my-tasks", {
//         headers: { Authorization: `Bearer ${token}` }
//       });
//       setTasks(res.data);
//     } catch (err) {
//       console.error(err);
//       setError("Failed to load your tasks");
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     fetchMyTasks();
//   }, []);

//   // Filter tasks based on showCompleted toggle
//   const filteredTasks = tasks.filter(task => 
//     showCompleted ? task.is_completed : !task.is_completed
//   );

//   if (loading) return <div className="min-h-screen bg-gray-50 flex items-center justify-center">Loading your tasks...</div>;
//   if (error) return <div className="min-h-screen bg-gray-50 p-8 text-red-600">{error}</div>;

//   return (
//  <div className="min-h-screen p-6 relative z-10 space-y-6">
//       <div className="max-w-6xl mx-auto">

//         {/* Header */}
//         <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
//           <div>
//             <h1 className="text-3xl font-semibold text-gray-900">My Assigned Tasks</h1>
//             <p className="text-gray-500 mt-1">
//               {showCompleted ? "Completed Projects" : "Active Projects"}
//             </p>
//           </div>

//           <div className="flex gap-3">
//             <button
//               onClick={() => setShowCompleted(false)}
//               className={`px-5 py-2 rounded-2xl text-sm font-medium transition-all ${
//                 !showCompleted 
//                   ? "bg-blue-600 text-white shadow-sm" 
//                   : "bg-white border border-gray-300 text-gray-700 hover:bg-gray-50"
//               }`}
//             >
//               Active Tasks
//             </button>
//             <button
//               onClick={() => setShowCompleted(true)}
//               className={`px-5 py-2 rounded-2xl text-sm font-medium transition-all ${
//                 showCompleted 
//                   ? "bg-emerald-600 text-white shadow-sm" 
//                   : "bg-white border border-gray-300 text-gray-700 hover:bg-gray-50"
//               }`}
//             >
//               Completed Tasks
//             </button>

//             <button
//               onClick={fetchMyTasks}
//               className="px-5 py-2 bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-2xl text-sm font-medium transition-all"
//             >
//               Refresh
//             </button>
//           </div>
//         </div>

//         {filteredTasks.length === 0 ? (
//           <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-12 text-center">
//             <p className="text-gray-500 text-lg">
//               {showCompleted 
//                 ? "No completed tasks yet." 
//                 : "No active tasks assigned to you at the moment."}
//             </p>
//           </div>
//         ) : (
//           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//             {filteredTasks.map((task) => (
//               <div
//                 key={task.id}
//                 className="bg-white border border-gray-200 rounded-3xl shadow-sm p-6 hover:shadow-md transition-all duration-200"
//               >
//                 <div className="flex justify-between items-start mb-4">
//                   <h3 className="font-semibold text-xl text-gray-900">{task.project_id}</h3>
                  
//                   <span
//                     className={`px-4 py-1 text-xs font-medium rounded-full ${
//                       task.is_completed
//                         ? "bg-emerald-100 text-emerald-700"
//                         : "bg-amber-100 text-amber-700"
//                     }`}
//                   >
//                     {task.is_completed ? "Completed" : "In Progress"}
//                   </span>
//                 </div>

//                 <div className="space-y-3 text-sm">
//                   <div>
//                     <p className="text-gray-500">Rate</p>
//                     <p className="font-medium text-gray-900">₹{task.test_rate}</p>
//                   </div>
//                   <div>
//                     <p className="text-gray-500">Return Mode</p>
//                     <p className="font-medium text-gray-800">{task.return_mode}</p>
//                   </div>
//                 </div>

//                 <div className="mt-8">
//                   <button
//                     onClick={() => {
//   if (task.is_completed) {
//     navigate(`/completed-task/${task.id}`);
//   } else {
//     navigate(`/perform-task/${task.id}`);
//   }
// }}
//                   >
//                     {task.is_completed ? "View Details" : "Start / Continue Task"}
//                   </button>
//                 </div>
//               </div>
//             ))}
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };

// export default EngineerDashboard;
import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import TopBar from "../components/TopBar";
import WeekCharts from "../components/WeekCharts";
import { useT, STAGE_LABELS } from "../i18n";
import { TimerBadge, CustomerDeadline, WorkStatusBadge, secondsLeft } from "../components/TaskTimer";
import { money } from "../utils/money";

// Work can only start after the member approves the device-collection proof
const needsProof = (stage) => stage === "collection" || stage === "proof_rejected";

const EngineerDashboard = () => {
  const t = useT();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCompleted, setShowCompleted] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const navigate = useNavigate();
  const API = "/api";

  const fetchMyTasks = async () => {
    try {
      setRefreshing(true);
      const token = localStorage.getItem("token");
      const res = await axios.get(`${API}/my-tasks`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTasks(res.data || []);
    } catch (err) {
      console.error(err);
      setError("Failed to load your tasks");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // device returns the Super Admin unlocked for me
  const [returns, setReturns] = useState([]);
  const [dispatchOf, setDispatchOf] = useState(null);
  const [disp, setDisp] = useState({ courier_company: "", tracking_number: "", receiver_name: "" });
  const [retMsg, setRetMsg] = useState("");
  const loadReturns = () => {
    const token = localStorage.getItem("token");
    axios.get(`${API}/device-returns`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => setReturns(r.data || [])).catch(() => {});
  };
  const markDispatched = async (r) => {
    const token = localStorage.getItem("token");
    try {
      await axios.post(`${API}/device-returns/${r.id}/dispatch`, disp,
        { headers: { Authorization: `Bearer ${token}` } });
      setDispatchOf(null); setDisp({ courier_company: "", tracking_number: "", receiver_name: "" });
      setRetMsg(t("Marked as dispatched. The customer and Tionix have been told."));
      loadReturns();
    } catch (err) {
      setRetMsg(t(err.response?.data?.detail || "Failed"));
    }
  };
  const toDo = returns.filter((r) => ["requested", "rejected", "approved"].includes(r.status));

  useEffect(() => {
    fetchMyTasks();
    loadReturns();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ==================== IMPROVED COMPLETION LOGIC ====================
  const processedTasks = useMemo(() => {
    return tasks.map(task => {
      // Completed = the member accepted the work (the server decides)
      const isCompleted = task.is_completed === true;
      return { ...task, isCompleted };
    });
  }, [tasks]);

  // ==================== STATS ====================
  const totalTasks = processedTasks.length;
  const completedTasks = processedTasks.filter(t => t.isCompleted).length;
  const activeTasks = totalTasks - completedTasks;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Late = the member's time limit has run out, or the customer's deadline has passed
  const isLate = (task) => {
    if (task.isCompleted) return false;
    const left = secondsLeft(task.timer);
    if (left !== null && left < 0) return true;
    const deadline = task.customer_deadline || task.deadline;
    if (!deadline) return false;
    const dueDate = new Date(deadline);
    dueDate.setHours(0, 0, 0, 0);
    return dueDate < today;
  };
  const delayedTasks = processedTasks.filter(isLate).length;

  // Filtered tasks based on toggle
  const filteredTasks = useMemo(() => {
    return processedTasks.filter(task => 
      showCompleted ? task.isCompleted : !task.isCompleted
    );
  }, [processedTasks, showCompleted]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg text-gray-600">{t("Loading your tasks...")}</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-full p-1 sm:p-4 lg:p-6 text-red-600 flex items-center justify-center">
        {error}
      </div>
    );
  }

  return (
    <div className="min-h-full p-1 sm:p-4 lg:p-6 relative z-10 space-y-6">
      {/* TopBar */}
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <TopBar />
      </div>

      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
   

        {/* KPI Cards */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-lg font-semibold text-gray-800">Your Performance</h2>
              <p className="text-sm text-gray-500">Task overview • This period</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-gradient-to-br from-blue-50 to-white border border-blue-100 rounded-2xl p-6 hover:border-blue-200 transition-all">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Total Tasks</p>
                  <h2 className="text-4xl font-semibold text-gray-900 mt-3">{totalTasks}</h2>
                </div>
                <div className="w-3 h-12 rounded-full bg-blue-500"></div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-amber-50 to-white border border-amber-100 rounded-2xl p-6 hover:border-amber-200 transition-all">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Active Tasks</p>
                  <h2 className="text-4xl font-semibold text-amber-600 mt-3">{activeTasks}</h2>
                </div>
                <div className="w-3 h-12 rounded-full bg-amber-500"></div>
              </div>
            </div>

            <div 
              className="bg-gradient-to-br from-red-50 to-white border border-red-100 rounded-2xl p-6 hover:border-red-200 transition-all cursor-pointer"
              onClick={() => setShowCompleted(false)}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Delayed Tasks</p>
                  <h2 className={`text-4xl font-semibold mt-3 ${delayedTasks > 0 ? "text-red-600 animate-pulse" : "text-gray-400"}`}>
                    {delayedTasks}
                  </h2>
                </div>
                <div className="w-3 h-12 rounded-full bg-red-500"></div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-emerald-50 to-white border border-emerald-100 rounded-2xl p-6 hover:border-emerald-200 transition-all">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Completed</p>
                  <h2 className="text-4xl font-semibold text-emerald-600 mt-3">{completedTasks}</h2>
                </div>
                <div className="w-3 h-12 rounded-full bg-emerald-500"></div>
              </div>
            </div>
          </div>
        </div>

        {/* His own work this week: hover a day for the details */}
        <WeekCharts engineer />

        {/* device return: unlocked by the Super Admin after the work is completed */}
        {toDo.length > 0 && (
          <div className="space-y-3" data-testid="return-alerts">
            {toDo.map((r) => (
              <div key={r.id} className={`rounded-2xl border p-5 shadow-sm ${
                r.status === "approved" ? "bg-emerald-50 border-emerald-300" : "bg-amber-50 border-amber-300"}`}>
                <p className="font-semibold text-gray-900">
                  {r.status === "approved"
                    ? `🚚 ${t("Ready to dispatch")}: ${t("Project")} ${r.project_id}`
                    : `📦 ${t("You have to return the devices now")}: ${t("Project")} ${r.project_id}`}
                </p>
                <p className="text-sm text-gray-700 mt-1">
                  {t("Return to")}: {r.contact_name} · {r.contact_mobile} · {r.return_address}
                </p>
                <p className="text-sm text-gray-600">
                  {t("Devices")}: {(r.devices || []).map((d) => `${d.model_number} (${d.imei})`).join(", ") || "—"}
                </p>
                {r.status === "rejected" && r.review_note && (
                  <p className="text-sm text-red-700 mt-1">{t("Your last proof was rejected")}: {r.review_note}</p>
                )}
                {r.status === "approved" && (
                  <p className="text-sm text-emerald-800 mt-1">
                    {r.method === "courier"
                      ? t("Approved. Send the devices by courier, then press Mark as dispatched and enter the courier company and tracking number.")
                      : t("Approved. Hand over the devices, then press Mark as dispatched and enter who received them.")}
                  </p>
                )}
                {r.status === "approved" && dispatchOf === r.id && (
                  <div className="flex flex-wrap gap-2 mt-3" data-testid="dispatch-form">
                    {r.method === "courier" ? (
                      <>
                        <input value={disp.courier_company} onChange={(e) => setDisp({ ...disp, courier_company: e.target.value })}
                          placeholder={t("Courier company")} className="px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                        <input value={disp.tracking_number} onChange={(e) => setDisp({ ...disp, tracking_number: e.target.value })}
                          placeholder={t("Tracking number")} className="px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                      </>
                    ) : (
                      <input value={disp.receiver_name} onChange={(e) => setDisp({ ...disp, receiver_name: e.target.value })}
                        placeholder={t("Name of the person who received the devices")}
                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                    )}
                    <button onClick={() => markDispatched(r)} className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold">
                      {t("Confirm")}
                    </button>
                    <button onClick={() => setDispatchOf(null)} className="px-4 py-2 rounded-lg border border-gray-300 text-sm">
                      {t("Cancel")}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        {retMsg && <div className="text-sm bg-blue-50 border border-blue-200 text-blue-800 rounded-lg px-4 py-2">{retMsg}</div>}

        {/* Quick Actions */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h2 className="font-semibold text-lg mb-4 text-gray-800">Quick Actions</h2>
          <div className="flex flex-wrap gap-4">
            <button
              onClick={() => setShowCompleted(false)}
              className="bg-white border border-gray-300 text-gray-700 px-6 py-3 rounded-2xl hover:bg-gray-50 font-medium transition-all"
            >
              View Active Tasks
            </button>
            <button
              onClick={() => setShowCompleted(true)}
              className="bg-white border border-gray-300 text-gray-700 px-6 py-3 rounded-2xl hover:bg-gray-50 font-medium transition-all"
            >
              View Completed Tasks
            </button>
            {toDo.map((r) => (r.status === "approved" ? (
              <button key={r.id} onClick={() => { setDispatchOf(r.id); setRetMsg(""); setDisp({ courier_company: "", tracking_number: "", receiver_name: r.contact_name || "" }); }}
                className="bg-emerald-600 text-white px-6 py-3 rounded-2xl hover:bg-emerald-700 font-medium transition-all">
                🚚 {t("Mark as dispatched")} · {r.project_id}
              </button>
            ) : (
              <button key={r.id} data-testid="return-button"
                onClick={() => navigate(`/collect-device/${r.task_id}?kind=return&return=${r.id}`)}
                className="bg-amber-500 text-white px-6 py-3 rounded-2xl hover:bg-amber-600 font-medium transition-all animate-pulse">
                📦 {t("Return devices")} · {r.project_id}
              </button>
            )))}
            {returns.filter((r) => ["submitted", "member_approved"].includes(r.status)).map((r) => (
              <span key={r.id} className="px-6 py-3 rounded-2xl border border-gray-200 bg-gray-50 text-gray-500 font-medium">
                ⏳ {t("Return proof being checked")} · {r.project_id}
              </span>
            ))}
          </div>
        </div>

        {/* Tasks Section */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">
                {showCompleted ? "Completed Tasks" : "Active Tasks"}
              </h2>
              <p className="text-sm text-gray-500">
                {t(`${filteredTasks.length} task${filteredTasks.length !== 1 ? "s" : ""}`)}
              </p>
            </div>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="bg-gray-50 rounded-2xl p-16 text-center">
              <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4 text-3xl">
                📋
              </div>
              <p className="text-gray-500 text-lg">
                {showCompleted 
                  ? "No completed tasks yet." 
                  : "No active tasks assigned to you at the moment."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className="bg-white border border-gray-100 rounded-3xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden"
                >
                  <div className="p-6">
                    <div className="flex flex-wrap gap-2 justify-between items-start mb-5">
                      <div>
                        <h3 className="font-semibold text-2xl text-gray-900">{task.project_id}</h3>
                        <p className="text-sm text-gray-500 mt-1 line-clamp-1">
                          {task.project_name || "Project Task"}
                        </p>
                      </div>

                      <WorkStatusBadge status={task.work_status || (task.isCompleted ? "completed" : "in_progress")} />
                    </div>

                    <div className="space-y-4 text-sm">
                      {!task.isCompleted && task.stage && (
                        <div className="flex justify-between">
                          <span className="text-gray-500">{t("Stage")}</span>
                          <span className={`font-medium ${needsProof(task.stage) ? "text-amber-700" : task.stage === "proof_submitted" ? "text-blue-700" : "text-emerald-700"}`}>
                            {t(STAGE_LABELS[task.stage] || task.stage)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between items-center">
                        <span className="text-gray-500">{t("Time limit")}</span>
                        <TimerBadge timer={task.timer} />
                      </div>
                      <div>
                        <CustomerDeadline date={task.customer_deadline} was={task.customer_deadline_was} onHold={!!task.on_hold} />
                      </div>
                      {task.total_subtasks > 0 && (
                        <div className="flex justify-between">
                          <span className="text-gray-500">{t("Subtasks")}</span>
                          <span className="font-medium text-gray-800">
                            {t("{a} of {b} done", { a: task.completed_subtasks, b: task.total_subtasks })}
                          </span>
                        </div>
                      )}
                      {task.work_status === "rework" && task.review_note && (
                        <div className="text-orange-700 bg-orange-50 rounded-xl px-3 py-2">
                          {t("Your member asked for rework")}: {task.review_note}
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-gray-500">{t("Rate")}</span>
                        <span className="font-semibold text-gray-900">{money(task, task.test_rate)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">{t("Return Mode")}</span>
                        <span className="font-medium text-gray-800">{task.return_mode || "—"}</span>
                      </div>
                    </div>
                  </div>

                  {!task.isCompleted && (
                    <div className="border-t border-gray-100 bg-gray-50 px-6 py-5 flex justify-end">
                      {needsProof(task.stage) ? (
                        <button
                          onClick={() => navigate(`/collect-device/${task.id}`)}
                          className="px-8 py-3.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold rounded-2xl transition-all active:scale-95"
                        >
                          📷 {t("Collect device")}
                        </button>
                      ) : task.stage === "proof_submitted" ? (
                        <span className="px-4 py-3 text-sm text-blue-700">{t("Waiting for your member to check the proof")}</span>
                      ) : task.work_status === "submitted" ? (
                        <span className="px-4 py-3 text-sm text-purple-700">{t("Sent for review. Waiting for your member.")}</span>
                      ) : (
                        <button
                          onClick={() => navigate(`/perform-task/${task.id}`)}
                          className="px-8 py-3.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-2xl transition-all active:scale-95"
                        >
                          {t("Continue Task →")}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EngineerDashboard;