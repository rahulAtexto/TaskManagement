// // // import React, { useState, useEffect } from "react";
// // // import axios from "axios";
// // // import { useNavigate } from "react-router-dom";

// // // const BASE_URL = "/api";

// // // function TaskManage() {
// // //   const navigate = useNavigate();

// // //   const [tasks, setTasks] = useState([]);
// // //   const [selectedTaskId, setSelectedTaskId] = useState("");
// // //   const [task, setTask] = useState(null);
// // //   const [project, setProject] = useState(null);
// // //   const [workLogs, setWorkLogs] = useState([]);
// // //   const [loading, setLoading] = useState(false);
// // //   const [refreshing, setRefreshing] = useState(false);
// // //   const [tasksLoading, setTasksLoading] = useState(false);
// // //   const [showProjectDetails, setShowProjectDetails] = useState(true);

// // //   // Toast State
// // //   const [toasts, setToasts] = useState([]);

// // //   const token = localStorage.getItem("token");

// // //   const authHeader = {
// // //     headers: {
// // //       Authorization: `Bearer ${token}`,
// // //     },
// // //   };

// // //   // ========================= TOAST =========================
// // //   const showToast = (message, type = "success") => {
// // //     const id = Date.now();
// // //     setToasts((prev) => [...prev, { id, message, type }]);

// // //     setTimeout(() => removeToast(id), 4000);
// // //   };

// // //   const removeToast = (id) => {
// // //     setToasts((prev) => prev.filter((toast) => toast.id !== id));
// // //   };

// // //   // ========================= FETCH TASKS =========================
// // //   // ========================= FETCH TASKS =========================
// // // // ========================= FETCH TASKS =========================
// // // const fetchTasks = async () => {
// // //   if (!token) return;

// // //   setTasksLoading(true);

// // //   try {
// // //     const res = await axios.get(`${BASE_URL}/tasks`, authHeader);
// // //     const allTasks = res.data || [];

// // //     // ✅ Show ALL tasks that are NOT completed
// // //     // This includes: Newly assigned, In-progress, Paused, etc.
// // //     const activeTasks = allTasks.filter((t) => {
// // //       return t.is_completed !== true;   // Only hide when explicitly true
// // //     });

// // //     setTasks(activeTasks);

// // //     // Deselect if current task got completed
// // //     if (selectedTaskId) {
// // //       const stillActive = activeTasks.find(
// // //         (t) => String(t.id) === String(selectedTaskId)
// // //       );

// // //       if (!stillActive) {
// // //         setSelectedTaskId("");
// // //         setTask(null);
// // //         setProject(null);
// // //         setWorkLogs([]);
// // //       }
// // //     }
// // //   } catch (err) {
// // //     console.error("Fetch tasks error:", err);
// // //     showToast("Failed to fetch tasks", "error");
// // //   }

// // //   setTasksLoading(false);
// // // };
// // //   // ========================= LOAD TASK DETAILS =========================
// // //   const loadTaskData = async (taskId) => {
// // //     if (!taskId) {
// // //       setTask(null);
// // //       setProject(null);
// // //       setWorkLogs([]);
// // //       return;
// // //     }

// // //     setLoading(true);

// // //     try {
// // //       const selected = tasks.find((t) => String(t.id) === String(taskId));
// // //       if (!selected) {
// // //         setLoading(false);
// // //         return;
// // //       }

// // //       setTask(selected);

// // //       const projectRes = await axios.get(
// // //         `${BASE_URL}/projects/${selected.project_id}`,
// // //         authHeader
// // //       );
// // //       setProject(projectRes.data);

// // //       const logsRes = await axios.get(
// // //         `${BASE_URL}/tasks/${taskId}/subtask-logs`,
// // //         authHeader
// // //       );
// // //       setWorkLogs(logsRes.data || []);
// // //     } catch (err) {
// // //       console.error(err);
// // //       showToast("Failed to load task data", "error");
// // //     }

// // //     setLoading(false);
// // //   };

// // //   // ========================= REFRESH LOGS =========================
// // //   const refreshLogs = async () => {
// // //     if (!selectedTaskId) return;

// // //     setRefreshing(true);
// // //     try {
// // //       const res = await axios.get(
// // //         `${BASE_URL}/tasks/${selectedTaskId}/subtask-logs`,
// // //         authHeader
// // //       );
// // //       setWorkLogs(res.data || []);
// // //     } catch (err) {
// // //       console.error(err);
// // //     }
// // //     setRefreshing(false);
// // //   };

// // //   // ========================= EFFECTS =========================
// // //   useEffect(() => {
// // //     fetchTasks();
// // //   }, []);

// // //   useEffect(() => {
// // //     const interval = setInterval(async () => {
// // //       await fetchTasks();
// // //       if (selectedTaskId) await refreshLogs();
// // //     }, 5000);

// // //     return () => clearInterval(interval);
// // //   }, [selectedTaskId]);

// // //   useEffect(() => {
// // //     if (selectedTaskId) {
// // //       loadTaskData(selectedTaskId);
// // //     }
// // //   }, [selectedTaskId, tasks]);

// // //   // ========================= HANDLERS =========================
// // //   const handleStartProject = async () => {
// // //     if (!selectedTaskId) return;

// // //     try {
// // //       await axios.post(
// // //         `${BASE_URL}/tasks/${selectedTaskId}/start`,
// // //         {},
// // //         authHeader
// // //       );

// // //       showToast("Project started successfully", "success");
// // //       await loadTaskData(selectedTaskId);
// // //       await fetchTasks();
// // //     } catch (err) {
// // //       showToast(
// // //         err.response?.data?.detail || "Failed to start project",
// // //         "error"
// // //       );
// // //     }
// // //   };

// // //   const handleEndProject = async () => {
// // //     if (!selectedTaskId) return;

// // //     try {
// // //       await axios.post(
// // //         `${BASE_URL}/tasks/${selectedTaskId}/end`,
// // //         {},
// // //         authHeader
// // //       );

// // //       showToast("Project ended successfully", "success");
// // //       await fetchTasks();

// // //       // Clear selection after ending
// // //       setSelectedTaskId("");
// // //       setTask(null);
// // //       setProject(null);
// // //       setWorkLogs([]);
// // //     } catch (err) {
// // //       showToast(
// // //         err.response?.data?.detail || "Failed to end project",
// // //         "error"
// // //       );
// // //     }
// // //   };

// // //   const calculateDuration = (start, end) => {
// // //     if (!start || !end) return "—";
// // //     const diff = new Date(end) - new Date(start);
// // //     const minutes = Math.floor(diff / 60000);
// // //     const hours = Math.floor(minutes / 60);
// // //     return hours > 0
// // //       ? `${hours}h ${minutes % 60}m`
// // //       : `${minutes}m`;
// // //   };

// // //   const renderRemark = (remark) => {
// // //     if (!remark) return <span className="text-gray-400">—</span>;

// // //     const urlRegex = /(https?:\/\/[^\s]+)/g;
// // //     const parts = remark.split(urlRegex);

// // //     return (
// // //       <span>
// // //         {parts.map((part, index) =>
// // //           urlRegex.test(part) ? (
// // //             <a
// // //               key={index}
// // //               href={part}
// // //               target="_blank"
// // //               rel="noopener noreferrer"
// // //               className="text-blue-600 hover:text-blue-700 underline hover:no-underline break-all"
// // //             >
// // //               {part}
// // //             </a>
// // //           ) : (
// // //             part
// // //           )
// // //         )}
// // //       </span>
// // //     );
// // //   };

// // //   // ========================= UI =========================
// // //   return (
// // // <div className="min-h-screen p-6 relative z-10">
// // //       <div className="max-w-6xl mx-auto space-y-6">
// // //         {/* HEADER */}
// // //         <div className="bg-gradient-to-r from-blue-700 to-indigo-600 text-white p-8 rounded-3xl shadow">
// // //           <h2 className="text-3xl font-semibold">Task Management</h2>
// // //           <p className="text-blue-100 mt-1">Monitor and control task execution</p>
// // //         </div>

// // //         {/* TASK SELECTOR */}
// // //         <div className="bg-white p-6 rounded-2xl shadow">
// // //           <div className="flex justify-between items-center mb-3">
// // //             <label className="block text-sm font-medium text-gray-600">
// // //               Select Task
// // //             </label>
// // //             <button
// // //               onClick={fetchTasks}
// // //               disabled={tasksLoading}
// // //               className="text-xs px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-xl flex items-center gap-1 text-gray-600"
// // //             >
// // //               {tasksLoading ? "⏳" : "↻ Refresh List"}
// // //             </button>
// // //           </div>

// // //           <select
// // //             value={selectedTaskId}
// // //             onChange={(e) => setSelectedTaskId(e.target.value)}
// // //             className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm"
// // //           >
// // //             <option value="">— Select a Task —</option>
// // //             {tasks.map((t) => (
// // //               <option key={t.id} value={t.id}>
// // //                 Task #{t.id} — {t.project_id}
// // //               </option>
// // //             ))}
// // //           </select>
// // //         </div>

// // //         {/* CONTENT */}
// // //         {task && (
// // //           <>
// // //             {/* PROJECT DETAILS */}
// // //             {project && (
// // //               <div className="bg-white rounded-2xl shadow overflow-hidden">
// // //                 <div
// // //                   onClick={() => setShowProjectDetails(!showProjectDetails)}
// // //                   className="px-6 py-5 flex justify-between items-center cursor-pointer hover:bg-gray-50 border-b"
// // //                 >
// // //                   <h3 className="font-semibold">Project Details</h3>
// // //                   <span className="text-blue-600 text-sm">
// // //                     {showProjectDetails ? "Hide ▲" : "Show ▼"}
// // //                   </span>
// // //                 </div>

// // //                 {showProjectDetails && (
// // //                   <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
// // //                     {[
// // //                       ["Project ID", project.project_id],
// // //                       ["Type", project.project_type],
// // //                       ["Country", project.country],
// // //                       ["State", project.state || "—"],
// // //                       ["City", project.city || "—"],
// // //                       ["Address", project.address || "—"],
// // //                       ["No. of Days", project.no_of_days],
// // //                       ["Deadline", project.deadline],
// // //                     ].map(([label, value], i) => (
// // //                       <div key={i} className="bg-gray-50 p-4 rounded-xl">
// // //                         <p className="text-gray-500 text-xs">{label}</p>
// // //                         <p className="font-medium">{value}</p>
// // //                       </div>
// // //                     ))}
// // //                   </div>
// // //                 )}
// // //               </div>
// // //             )}

// // //             {/* ACTION BUTTONS */}
// // //             <div className="flex gap-4">
// // //               <button
// // //                 onClick={handleStartProject}
// // //                 className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3.5 rounded-2xl font-medium transition text-sm shadow"
// // //               >
// // //                 Start / Restart Project
// // //               </button>

// // //               <button
// // //                 onClick={handleEndProject}
// // //                 className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3.5 rounded-2xl font-medium transition text-sm shadow"
// // //               >
// // //                 End Project
// // //               </button>
// // //             </div>

// // //             {/* WORK LOGS */}
// // //             <div className="bg-white rounded-2xl shadow p-6">
// // //               <div className="flex justify-between items-center mb-6">
// // //                 <h3 className="text-xl font-semibold">Subtask Performance Log</h3>
// // //                 <button
// // //                   onClick={refreshLogs}
// // //                   disabled={refreshing}
// // //                   className="px-5 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-xl flex items-center gap-2"
// // //                 >
// // //                   {refreshing ? "Refreshing..." : "↻ Refresh"}
// // //                 </button>
// // //               </div>

// // //               {workLogs.length === 0 ? (
// // //                 <div className="text-center py-16 text-gray-500">
// // //                   No subtasks performed yet.
// // //                 </div>
// // //               ) : (
// // //                 <div className="overflow-x-auto">
// // //                   <table className="w-full min-w-[900px]">
// // //                     <thead>
// // //                       <tr className="bg-gray-50 border-b">
// // //                         <th className="p-4 text-left">Subtask</th>
// // //                         <th className="p-4 text-left w-48">Category</th>
// // //                         <th className="p-4 text-left">Start Time</th>
// // //                         <th className="p-4 text-left">End Time</th>
// // //                         <th className="p-4 text-left">Duration</th>
// // //                         <th className="p-4 text-left">Remarks</th>
// // //                       </tr>
// // //                     </thead>
// // //                     <tbody className="divide-y">
// // //                       {workLogs.map((log, i) => (
// // //                         <tr key={i} className="hover:bg-gray-50">
// // //                           <td className="p-4 font-medium">{log.subtask_name || "—"}</td>
// // //                           <td className="p-4 text-sm text-gray-600 font-medium">
// // //                             {log.category || "—"}
// // //                           </td>
// // //                           <td className="p-4 text-sm text-gray-600">
// // //                             {log.start_time
// // //                               ? new Date(log.start_time).toLocaleString()
// // //                               : "—"}
// // //                           </td>
// // //                           <td className="p-4 text-sm text-gray-600">
// // //                             {log.end_time
// // //                               ? new Date(log.end_time).toLocaleString()
// // //                               : "In Progress"}
// // //                           </td>
// // //                           <td className="p-4 text-sm font-medium">
// // //                             {calculateDuration(log.start_time, log.end_time)}
// // //                           </td>
// // //                           <td className="p-4 text-sm text-gray-700 break-all">
// // //                             {renderRemark(log.remarks)}
// // //                           </td>
// // //                         </tr>
// // //                       ))}
// // //                     </tbody>
// // //                   </table>
// // //                 </div>
// // //               )}
// // //             </div>
// // //           </>
// // //         )}
// // //       </div>

// // //       {/* TOAST CONTAINER */}
// // //       <div className="fixed top-6 right-6 z-50 flex flex-col gap-2">
// // //         {toasts.map((toast) => (
// // //           <div
// // //             key={toast.id}
// // //             className={`w-80 bg-white rounded-2xl shadow-xl border-l-4 overflow-hidden transition-all duration-300 ${
// // //               toast.type === "success" ? "border-l-green-500" : "border-l-red-500"
// // //             }`}
// // //           >
// // //             <div className="px-5 py-4 flex items-start gap-3">
// // //               <div
// // //                 className={`text-xl mt-0.5 ${
// // //                   toast.type === "success" ? "text-green-500" : "text-red-500"
// // //                 }`}
// // //               >
// // //                 ●
// // //               </div>
// // //               <div className="flex-1 text-sm text-gray-700 font-medium leading-snug">
// // //                 {toast.message}
// // //               </div>
// // //               <button
// // //                 onClick={() => removeToast(toast.id)}
// // //                 className="text-gray-400 hover:text-gray-600 text-lg font-light -mt-1"
// // //               >
// // //                 ×
// // //               </button>
// // //             </div>
// // //           </div>
// // //         ))}
// // //       </div>
// // //     </div>
// // //   );
// // // }

// // // export default TaskManage;
// // import React, { useState, useEffect } from "react";
// // import axios from "axios";
// // import { useNavigate } from "react-router-dom";

// // const BASE_URL = "/api";

// // function TaskManage() {
// //   const navigate = useNavigate();

// //   const [tasks, setTasks] = useState([]);
// //   const [selectedTaskId, setSelectedTaskId] = useState("");
// //   const [task, setTask] = useState(null);
// //   const [project, setProject] = useState(null);
// //   const [workLogs, setWorkLogs] = useState([]);

// //   const [loading, setLoading] = useState(false);
// //   const [tasksLoading, setTasksLoading] = useState(false);
// //   const [refreshing, setRefreshing] = useState(false);
// //   const [showProjectDetails, setShowProjectDetails] = useState(true);

// //   // Toast
// //   const [toasts, setToasts] = useState([]);

// //   const token = localStorage.getItem("token");
// //   const authHeader = { headers: { Authorization: `Bearer ${token}` } };

// //   // Toast Helper
// //   const showToast = (message, type = "success") => {
// //     const id = Date.now();
// //     setToasts((prev) => [...prev, { id, message, type }]);
// //     setTimeout(() => removeToast(id), 4000);
// //   };

// //   const removeToast = (id) => {
// //     setToasts((prev) => prev.filter((t) => t.id !== id));
// //   };

// //   // Fetch All Tasks
// //   const fetchTasks = async (silent = false) => {
// //     if (!token) return;

// //     setTasksLoading(true);
// //     try {
// //       const res = await axios.get(`${BASE_URL}/tasks`, authHeader);
// //       const allTasks = res.data || [];

// //       // Show only non-completed tasks
// //       const activeTasks = allTasks.filter((t) => t.is_completed !== true);

// //       setTasks(activeTasks);

// //       // If currently selected task is no longer active, clear it
// //       if (selectedTaskId) {
// //         const stillExists = activeTasks.some((t) => String(t.id) === String(selectedTaskId));
// //         if (!stillExists) {
// //           setSelectedTaskId("");
// //           setTask(null);
// //           setProject(null);
// //           setWorkLogs([]);
// //         }
// //       }
// //     } catch (err) {
// //       console.error("Fetch tasks error:", err);
// //       if (!silent) {
// //         showToast("Failed to fetch tasks", "error");
// //       }
// //     } finally {
// //       setTasksLoading(false);
// //     }
// //   };

// //   // Load Single Task Details
// //   const loadTaskData = async (taskId) => {
// //     if (!taskId) return;

// //     setLoading(true);
// //     try {
// //       const selected = tasks.find((t) => String(t.id) === String(taskId));
// //       if (!selected) return;

// //       setTask(selected);

// //       // Get Project Details
// //       const projectRes = await axios.get(
// //         `${BASE_URL}/projects/${selected.project_id}`,
// //         authHeader
// //       );
// //       setProject(projectRes.data);

// //       // Get Work Logs
// //       const logsRes = await axios.get(
// //         `${BASE_URL}/tasks/${taskId}/subtask-logs`,
// //         authHeader
// //       );
// //       setWorkLogs(logsRes.data || []);
// //     } catch (err) {
// //       console.error(err);
// //       showToast("Failed to load task details", "error");
// //     } finally {
// //       setLoading(false);
// //     }
// //   };

// //   // Refresh Logs Only
// //   const refreshLogs = async () => {
// //     if (!selectedTaskId) return;
// //     setRefreshing(true);
// //     try {
// //       const res = await axios.get(
// //         `${BASE_URL}/tasks/${selectedTaskId}/subtask-logs`,
// //         authHeader
// //       );
// //       setWorkLogs(res.data || []);
// //     } catch (err) {
// //       console.error(err);
// //       // Silent fail for auto-refresh
// //     } finally {
// //       setRefreshing(false);
// //     }
// //   };

// //   // Initial Load
// //   useEffect(() => {
// //     fetchTasks();
// //   }, []);

// //   // Auto Refresh every 8 seconds (less aggressive)
// //   useEffect(() => {
// //     const interval = setInterval(() => {
// //       fetchTasks(true);        // silent = true (no toast spam)
// //       if (selectedTaskId) refreshLogs();
// //     }, 8000);

// //     return () => clearInterval(interval);
// //   }, [selectedTaskId]);

// //   // Load task when selection changes
// //   useEffect(() => {
// //     if (selectedTaskId) {
// //       loadTaskData(selectedTaskId);
// //     }
// //   }, [selectedTaskId, tasks]);

// //   const handleStartProject = async () => {
// //     if (!selectedTaskId) return;
// //     try {
// //       await axios.post(`${BASE_URL}/tasks/${selectedTaskId}/start`, {}, authHeader);
// //       showToast("Project started successfully", "success");
// //       await loadTaskData(selectedTaskId);
// //       await fetchTasks(true);
// //     } catch (err) {
// //       showToast(err.response?.data?.detail || "Failed to start project", "error");
// //     }
// //   };

// //   const handleEndProject = async () => {
// //     if (!selectedTaskId) return;
// //     try {
// //       await axios.post(`${BASE_URL}/tasks/${selectedTaskId}/end`, {}, authHeader);
// //       showToast("Project ended successfully", "success");
// //       await fetchTasks(true);
// //       setSelectedTaskId("");
// //       setTask(null);
// //       setProject(null);
// //       setWorkLogs([]);
// //     } catch (err) {
// //       showToast(err.response?.data?.detail || "Failed to end project", "error");
// //     }
// //   };

// //   const calculateDuration = (start, end) => {
// //     if (!start || !end) return "—";
// //     const diff = new Date(end) - new Date(start);
// //     const minutes = Math.floor(diff / 60000);
// //     const hours = Math.floor(minutes / 60);
// //     return hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
// //   };

// //   const renderRemark = (remark) => {
// //     if (!remark) return <span className="text-gray-400">—</span>;
// //     return <span className="break-words">{remark}</span>;
// //   };

// //   return (
// //     <div className="min-h-screen p-6 relative z-10">
// //       <div className="max-w-6xl mx-auto space-y-6">

// //         {/* HEADER */}
// //         <div className="bg-gradient-to-r from-blue-700 to-indigo-600 text-white p-8 rounded-3xl shadow">
// //           <h2 className="text-3xl font-semibold">Task Management</h2>
// //           <p className="text-blue-100 mt-1">Monitor and control task execution</p>
// //         </div>

// //         {/* TASK SELECTOR */}
// //         <div className="bg-white p-6 rounded-2xl shadow">
// //           <div className="flex justify-between items-center mb-3">
// //             <label className="block text-sm font-medium text-gray-600">Select Task</label>
// //             <button
// //               onClick={() => fetchTasks(false)}
// //               disabled={tasksLoading}
// //               className="text-xs px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-xl flex items-center gap-1 text-gray-600"
// //             >
// //               {tasksLoading ? "⏳" : "↻ Refresh"}
// //             </button>
// //           </div>

// //           <select
// //             value={selectedTaskId}
// //             onChange={(e) => setSelectedTaskId(e.target.value)}
// //             className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm"
// //           >
// //             <option value="">— Select a Task —</option>
// //             {tasks.map((t) => (
// //               <option key={t.id} value={t.id}>
// //                 #{t.id} — {t.project_id}
// //               </option>
// //             ))}
// //           </select>
// //         </div>

// //         {/* MAIN CONTENT */}
// //         {task && (
// //           <>
// //             {/* Project Details */}
// //             {project && (
// //               <div className="bg-white rounded-2xl shadow overflow-hidden">
// //                 <div
// //                   onClick={() => setShowProjectDetails(!showProjectDetails)}
// //                   className="px-6 py-5 flex justify-between items-center cursor-pointer hover:bg-gray-50 border-b"
// //                 >
// //                   <h3 className="font-semibold">Project Details</h3>
// //                   <span className="text-blue-600 text-sm">
// //                     {showProjectDetails ? "Hide ▲" : "Show ▼"}
// //                   </span>
// //                 </div>

// //                 {showProjectDetails && (
// //                   <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
// //                     {[
// //                       ["Project ID", project.project_id],
// //                       ["Type", project.project_type],
// //                       ["Country", project.country],
// //                       ["State", project.state || "—"],
// //                       ["City", project.city || "—"],
// //                       ["Address", project.address || "—"],
// //                       ["No. of Days", project.no_of_days],
// //                       ["Deadline", project.deadline],
// //                     ].map(([label, value], i) => (
// //                       <div key={i} className="bg-gray-50 p-4 rounded-xl">
// //                         <p className="text-gray-500 text-xs">{label}</p>
// //                         <p className="font-medium">{value}</p>
// //                       </div>
// //                     ))}
// //                   </div>
// //                 )}
// //               </div>
// //             )}

// //             {/* Action Buttons */}
// //             <div className="flex gap-4">
// //               <button
// //                 onClick={handleStartProject}
// //                 className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3.5 rounded-2xl font-medium transition text-sm shadow"
// //               >
// //                 Start / Restart Project
// //               </button>

// //               <button
// //                 onClick={handleEndProject}
// //                 className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3.5 rounded-2xl font-medium transition text-sm shadow"
// //               >
// //                 End Project
// //               </button>
// //             </div>

// //             {/* Work Logs */}
// //             <div className="bg-white rounded-2xl shadow p-6">
// //               <div className="flex justify-between items-center mb-6">
// //                 <h3 className="text-xl font-semibold">Subtask Performance Log</h3>
// //                 <button
// //                   onClick={refreshLogs}
// //                   disabled={refreshing}
// //                   className="px-5 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-xl flex items-center gap-2"
// //                 >
// //                   {refreshing ? "Refreshing..." : "↻ Refresh"}
// //                 </button>
// //               </div>

// //               {workLogs.length === 0 ? (
// //                 <div className="text-center py-16 text-gray-500">
// //                   No subtasks performed yet.
// //                 </div>
// //               ) : (
// //                 <div className="overflow-x-auto">
// //                   <table className="w-full min-w-[900px]">
// //                     <thead>
// //                       <tr className="bg-gray-50 border-b">
// //                         <th className="p-4 text-left">Subtask</th>
// //                         <th className="p-4 text-left w-48">Category</th>
// //                         <th className="p-4 text-left">Start Time</th>
// //                         <th className="p-4 text-left">End Time</th>
// //                         <th className="p-4 text-left">Duration</th>
// //                         <th className="p-4 text-left">Remarks</th>
// //                       </tr>
// //                     </thead>
// //                     <tbody className="divide-y">
// //                       {workLogs.map((log, i) => (
// //                         <tr key={i} className="hover:bg-gray-50">
// //                           <td className="p-4 font-medium">{log.subtask_name || "—"}</td>
// //                           <td className="p-4 text-sm text-gray-600 font-medium">
// //                             {log.category || "—"}
// //                           </td>
// //                           <td className="p-4 text-sm text-gray-600">
// //                             {log.start_time ? new Date(log.start_time).toLocaleString() : "—"}
// //                           </td>
// //                           <td className="p-4 text-sm text-gray-600">
// //                             {log.end_time ? new Date(log.end_time).toLocaleString() : "In Progress"}
// //                           </td>
// //                           <td className="p-4 text-sm font-medium">
// //                             {calculateDuration(log.start_time, log.end_time)}
// //                           </td>
// //                           <td className="p-4 text-sm text-gray-700 break-all">
// //                             {renderRemark(log.remarks)}
// //                           </td>
// //                         </tr>
// //                       ))}
// //                     </tbody>
// //                   </table>
// //                 </div>
// //               )}
// //             </div>
// //           </>
// //         )}
// //       </div>

// //       {/* Toast Container */}
// //       <div className="fixed top-6 right-6 z-50 flex flex-col gap-2">
// //         {toasts.map((toast) => (
// //           <div
// //             key={toast.id}
// //             className={`w-80 bg-white rounded-2xl shadow-xl border-l-4 overflow-hidden ${
// //               toast.type === "success" ? "border-l-green-500" : "border-l-red-500"
// //             }`}
// //           >
// //             <div className="px-5 py-4 flex items-start gap-3">
// //               <div className={`text-xl mt-0.5 ${toast.type === "success" ? "text-green-500" : "text-red-500"}`}>
// //                 ●
// //               </div>
// //               <div className="flex-1 text-sm text-gray-700 font-medium leading-snug">
// //                 {toast.message}
// //               </div>
// //               <button onClick={() => removeToast(toast.id)} className="text-gray-400 hover:text-gray-600 text-lg -mt-1">
// //                 ×
// //               </button>
// //             </div>
// //           </div>
// //         ))}
// //       </div>
// //     </div>
// //   );
// // }

// // export default TaskManage;

// import React, { useState, useEffect } from "react";
// import axios from "axios";
// import { useNavigate } from "react-router-dom";

// const BASE_URL = "/api";

// function TaskManage() {
//   const navigate = useNavigate();

//   const [tasks, setTasks] = useState([]);
//   const [selectedTaskId, setSelectedTaskId] = useState("");
//   const [task, setTask] = useState(null);
//   const [project, setProject] = useState(null);
//   const [workLogs, setWorkLogs] = useState([]);

//   const [loading, setLoading] = useState(false);
//   const [tasksLoading, setTasksLoading] = useState(false);
//   const [refreshing, setRefreshing] = useState(false);
//   const [showProjectDetails, setShowProjectDetails] = useState(true);

//   const [toasts, setToasts] = useState([]);

//   const token = localStorage.getItem("token");
//   const authHeader = { headers: { Authorization: `Bearer ${token}` } };

//   // Toast Helper
//   const showToast = (message, type = "success") => {
//     const id = Date.now();
//     setToasts((prev) => [...prev, { id, message, type }]);
//     setTimeout(() => removeToast(id), 4000);
//   };

//   const removeToast = (id) => {
//     setToasts((prev) => prev.filter((t) => t.id !== id));
//   };

//   // Fetch Tasks - FIXED: Show all tasks that are not fully completed
//   const fetchTasks = async (silent = false) => {
//     if (!token) return;

//     setTasksLoading(true);
//     try {
//       const res = await axios.get(`${BASE_URL}/tasks`, authHeader);
//       let allTasks = res.data || [];

//       // ✅ Only hide tasks that are explicitly fully completed
//       const activeTasks = allTasks.filter((t) => {
//         return t.is_completed !== true && t.is_completed !== "true";
//       });

//       setTasks(activeTasks);

//       // Keep current selection if task is still active
//       if (selectedTaskId) {
//         const stillActive = activeTasks.some((t) => String(t.id) === String(selectedTaskId));
//         if (!stillActive) {
//           setSelectedTaskId("");
//           setTask(null);
//           setProject(null);
//           setWorkLogs([]);
//         }
//       }
//     } catch (err) {
//       console.error("Fetch tasks error:", err);
//       if (!silent) showToast("Failed to fetch tasks", "error");
//     } finally {
//       setTasksLoading(false);
//     }
//   };

//   // Load Task Details
//   const loadTaskData = async (taskId) => {
//     if (!taskId) return;

//     setLoading(true);
//     try {
//       const selected = tasks.find((t) => String(t.id) === String(taskId));
//       if (!selected) return;

//       setTask(selected);

//       const projectRes = await axios.get(
//         `${BASE_URL}/projects/${selected.project_id}`,
//         authHeader
//       );
//       setProject(projectRes.data);

//       const logsRes = await axios.get(
//         `${BASE_URL}/tasks/${taskId}/subtask-logs`,
//         authHeader
//       );
//       setWorkLogs(logsRes.data || []);
//     } catch (err) {
//       console.error(err);
//       showToast("Failed to load task details", "error");
//     } finally {
//       setLoading(false);
//     }
//   };

//   const refreshLogs = async () => {
//     if (!selectedTaskId) return;
//     setRefreshing(true);
//     try {
//       const res = await axios.get(
//         `${BASE_URL}/tasks/${selectedTaskId}/subtask-logs`,
//         authHeader
//       );
//       setWorkLogs(res.data || []);
//     } catch (err) {
//       console.error(err);
//     } finally {
//       setRefreshing(false);
//     }
//   };

//   // Effects
//   useEffect(() => {
//     fetchTasks();
//   }, []);

//   useEffect(() => {
//     const interval = setInterval(() => {
//       fetchTasks(true);
//       if (selectedTaskId) refreshLogs();
//     }, 8000);
//     return () => clearInterval(interval);
//   }, [selectedTaskId]);

//   useEffect(() => {
//     if (selectedTaskId) loadTaskData(selectedTaskId);
//   }, [selectedTaskId, tasks]);

//   // Handlers
//   const handleStartProject = async () => {
//     if (!selectedTaskId) return;
//     try {
//       await axios.post(`${BASE_URL}/tasks/${selectedTaskId}/start`, {}, authHeader);
//       showToast("Shift started successfully", "success");
//       await loadTaskData(selectedTaskId);
//       await fetchTasks(true);
//     } catch (err) {
//       showToast(err.response?.data?.detail || "Failed to start shift", "error");
//     }
//   };

//   const handleEndProject = async () => {
//     if (!selectedTaskId) return;
//     try {
//       await axios.post(`${BASE_URL}/tasks/${selectedTaskId}/end`, {}, authHeader);
//       showToast("Current shift ended successfully", "success");
      
//       // ✅ Do NOT remove from list - only refresh
//       await loadTaskData(selectedTaskId);
//       await fetchTasks(true);
//     } catch (err) {
//       showToast(err.response?.data?.detail || "Failed to end shift", "error");
//     }
//   };

//   const calculateDuration = (start, end) => {
//     if (!start || !end) return "—";
//     const diff = new Date(end) - new Date(start);
//     const minutes = Math.floor(diff / 60000);
//     const hours = Math.floor(minutes / 60);
//     return hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
//   };

//   const renderRemark = (remark) => {
//     if (!remark) return <span className="text-gray-400">—</span>;
//     return <span className="break-words">{remark}</span>;
//   };

//   return (
//     <div className="min-h-screen p-6 relative z-10 bg-gray-50">
//       <div className="max-w-6xl mx-auto space-y-6">

//         {/* Header */}
//         <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
//           <h2 className="text-3xl font-semibold text-gray-900">Task Management</h2>
//           <p className="text-gray-500 mt-1">Monitor active tasks and control execution</p>
//         </div>

//         {/* Task Selector */}
//         <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
//           <div className="flex justify-between items-center mb-4">
//             <label className="text-sm font-medium text-gray-600">Select Active Task</label>
//             <button
//               onClick={() => fetchTasks(false)}
//               disabled={tasksLoading}
//               className="text-xs px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-xl flex items-center gap-1.5 text-gray-600 transition"
//             >
//               {tasksLoading ? "⏳" : "↻ Refresh"}
//             </button>
//           </div>

//           <select
//             value={selectedTaskId}
//             onChange={(e) => setSelectedTaskId(e.target.value)}
//             className="w-full p-3.5 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
//           >
//             <option value="">— Select a Task —</option>
//             {tasks.map((t) => (
//               <option key={t.id} value={t.id}>
//                 #{t.id} — {t.project_id}
//               </option>
//             ))}
//           </select>
//         </div>

//         {/* Main Content */}
//         {task && (
//           <>
//             {/* Project Details */}
//             {project && (
//               <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
//                 <div
//                   onClick={() => setShowProjectDetails(!showProjectDetails)}
//                   className="px-6 py-5 flex justify-between items-center cursor-pointer hover:bg-gray-50 border-b"
//                 >
//                   <h3 className="font-semibold text-gray-800">Project Details</h3>
//                   <span className="text-blue-600 text-sm font-medium">
//                     {showProjectDetails ? "Hide ▲" : "Show ▼"}
//                   </span>
//                 </div>

//                 {showProjectDetails && (
//                   <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
//                     {[
//                       ["Project ID", project.project_id],
//                       ["Type", project.project_type],
//                       ["Country", project.country],
//                       ["State", project.state || "—"],
//                       ["City", project.city || "—"],
//                       ["Address", project.address || "—"],
//                       ["No. of Days", project.no_of_days],
//                       ["Deadline", project.deadline],
//                     ].map(([label, value], i) => (
//                       <div key={i} className="bg-gray-50 p-4 rounded-xl">
//                         <p className="text-gray-500 text-xs">{label}</p>
//                         <p className="font-medium text-gray-800">{value}</p>
//                       </div>
//                     ))}
//                   </div>
//                 )}
//               </div>
//             )}

//             {/* Action Buttons */}
//             <div className="flex gap-4">
//               <button
//                 onClick={handleStartProject}
//                 className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3.5 rounded-2xl font-medium text-sm transition shadow-sm"
//               >
//                 Start / Restart Shift
//               </button>

//               <button
//                 onClick={handleEndProject}
//                 className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3.5 rounded-2xl font-medium text-sm transition shadow-sm"
//               >
//                 End Current Shift
//               </button>
//             </div>

//             {/* Subtask Logs */}
//             <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
//               <div className="flex justify-between items-center mb-6">
//                 <h3 className="text-xl font-semibold text-gray-800">Subtask Performance Log</h3>
//                 <button
//                   onClick={refreshLogs}
//                   disabled={refreshing}
//                   className="px-5 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-xl flex items-center gap-2 transition"
//                 >
//                   {refreshing ? "Refreshing..." : "↻ Refresh"}
//                 </button>
//               </div>

//               {workLogs.length === 0 ? (
//                 <div className="text-center py-16 text-gray-500">
//                   No subtasks performed yet.
//                 </div>
//               ) : (
//                 <div className="overflow-x-auto">
//                   <table className="w-full min-w-[900px]">
//                     <thead>
//                       <tr className="bg-gray-50 border-b">
//                         <th className="p-4 text-left font-medium text-gray-600">Subtask</th>
//                         <th className="p-4 text-left w-48 font-medium text-gray-600">Category</th>
//                         <th className="p-4 text-left font-medium text-gray-600">Start Time</th>
//                         <th className="p-4 text-left font-medium text-gray-600">End Time</th>
//                         <th className="p-4 text-left font-medium text-gray-600">Duration</th>
//                         <th className="p-4 text-left font-medium text-gray-600">Remarks</th>
//                       </tr>
//                     </thead>
//                     <tbody className="divide-y divide-gray-100">
//                       {workLogs.map((log, i) => (
//                         <tr key={i} className="hover:bg-gray-50 transition">
//                           <td className="p-4 font-medium">{log.subtask_name || "—"}</td>
//                           <td className="p-4 text-sm text-gray-600">{log.category || "—"}</td>
//                           <td className="p-4 text-sm text-gray-600">
//                             {log.start_time ? new Date(log.start_time).toLocaleString() : "—"}
//                           </td>
//                           <td className="p-4 text-sm text-gray-600">
//                             {log.end_time ? new Date(log.end_time).toLocaleString() : "In Progress"}
//                           </td>
//                           <td className="p-4 text-sm font-medium">
//                             {calculateDuration(log.start_time, log.end_time)}
//                           </td>
//                           <td className="p-4 text-sm text-gray-700 break-all">
//                             {renderRemark(log.remarks)}
//                           </td>
//                         </tr>
//                       ))}
//                     </tbody>
//                   </table>
//                 </div>
//               )}
//             </div>
//           </>
//         )}
//       </div>

//       {/* Toast Container */}
//       <div className="fixed top-6 right-6 z-50 flex flex-col gap-2">
//         {toasts.map((toast) => (
//           <div
//             key={toast.id}
//             className={`w-80 bg-white rounded-2xl shadow-xl border-l-4 overflow-hidden ${
//               toast.type === "success" ? "border-l-emerald-500" : "border-l-red-500"
//             }`}
//           >
//             <div className="px-5 py-4 flex items-start gap-3">
//               <div className={`text-xl mt-0.5 ${toast.type === "success" ? "text-emerald-500" : "text-red-500"}`}>
//                 ●
//               </div>
//               <div className="flex-1 text-sm text-gray-700 font-medium leading-snug">
//                 {toast.message}
//               </div>
//               <button
//                 onClick={() => removeToast(toast.id)}
//                 className="text-gray-400 hover:text-gray-600 text-lg -mt-1"
//               >
//                 ×
//               </button>
//             </div>
//           </div>
//         ))}
//       </div>
//     </div>
//   );
// }

// export default TaskManage;
import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { formatHours } from "../utils/duration";
import { OnHoldBanner } from "../components/TaskTimer";

const BASE_URL = "/api";

function TaskManage() {
  const navigate = useNavigate();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
const dropdownRef = useRef(null);
  const [tasks, setTasks] = useState([]);
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [task, setTask] = useState(null);
  const [project, setProject] = useState(null);
  const [workLogs, setWorkLogs] = useState([]);

  const [loading, setLoading] = useState(false);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showProjectDetails, setShowProjectDetails] = useState(false); // Default collapsed

  const [toasts, setToasts] = useState([]);

  const token = localStorage.getItem("token");
  const authHeader = { headers: { Authorization: `Bearer ${token}` } };

  // Toast Helper
  const showToast = (message, type = "success") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => removeToast(id), 4000);
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const fetchTasks = async (silent = false) => {
    if (!token) return;
    setTasksLoading(true);
    try {
      const res = await axios.get(`${BASE_URL}/tasks`, authHeader);
      const allTasks = res.data || [];

      const activeTasks = allTasks.filter((t) => t.is_completed !== true && t.is_completed !== "true");
      setTasks(activeTasks);

      if (selectedTaskId) {
        const stillActive = activeTasks.some((t) => String(t.id) === String(selectedTaskId));
        if (!stillActive) {
          setSelectedTaskId("");
          setTask(null);
          setProject(null);
          setWorkLogs([]);
        }
      }
    } catch (err) {
      console.error(err);
      if (!silent) showToast("Failed to fetch tasks", "error");
    } finally {
      setTasksLoading(false);
    }
  };

  const loadTaskData = async (taskId) => {
    if (!taskId) return;
    setLoading(true);
    try {
      const selected = tasks.find((t) => String(t.id) === String(taskId));
      if (!selected) return;

      setTask(selected);

      const projectRes = await axios.get(`${BASE_URL}/projects/${selected.project_id}`, authHeader);
      setProject(projectRes.data);

      const logsRes = await axios.get(`${BASE_URL}/tasks/${taskId}/subtask-logs`, authHeader);
      setWorkLogs(logsRes.data || []);
    } catch (err) {
      console.error(err);
      showToast("Failed to load task details", "error");
    } finally {
      setLoading(false);
    }
  };

  const refreshLogs = async () => {
    if (!selectedTaskId) return;
    setRefreshing(true);
    try {
      const res = await axios.get(`${BASE_URL}/tasks/${selectedTaskId}/subtask-logs`, authHeader);
      setWorkLogs(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchTasks(); }, []);
  useEffect(() => {
    const interval = setInterval(() => {
      fetchTasks(true);
      if (selectedTaskId) refreshLogs();
    }, 8000);
    return () => clearInterval(interval);
  }, [selectedTaskId]);

  useEffect(() => {
    if (selectedTaskId) loadTaskData(selectedTaskId);
  }, [selectedTaskId, tasks]);

  const handleStartProject = async () => {
    if (!selectedTaskId) return;
    try {
      await axios.post(`${BASE_URL}/tasks/${selectedTaskId}/start`, {}, authHeader);
      showToast("Shift started successfully", "success");
      await loadTaskData(selectedTaskId);
      await fetchTasks(true);
    } catch (err) {
      showToast(err.response?.data?.detail || "Failed to start shift", "error");
    }
  };

  const handleEndProject = async () => {
    if (!selectedTaskId) return;
    try {
      await axios.post(`${BASE_URL}/tasks/${selectedTaskId}/end`, {}, authHeader);
      showToast("Shift ended / paused. The timer is paused until you start again.", "success");
      await loadTaskData(selectedTaskId);
      await fetchTasks(true);
    } catch (err) {
      showToast(err.response?.data?.detail || "Failed to end shift", "error");
    }
  };

  const calculateDuration = (start, end) => {
    if (!start || !end) return "—";
    const diff = new Date(end) - new Date(start);
    return formatHours(diff / 3600000);
  };

  const renderRemark = (remark) => remark ? <span className="break-words">{remark}</span> : <span className="text-gray-400">—</span>;

  return (
<div className="min-h-full p-1 sm:p-4 lg:p-6 relative z-10">
      <div className="max-w-6xl mx-auto space-y-6">

        {/* Blue Header - Matching TaskAssign Style */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-2xl p-4 sm:p-8 shadow">
          <h2 className="text-3xl font-semibold">Task Management</h2>
          <p className="text-blue-100 mt-1">Monitor and control active task execution</p>
        </div>

        {/* Compact Task Selector */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
          

          <div className="relative" ref={dropdownRef}>
  <button
    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
    className="w-full px-4 py-3.5 text-left bg-white border-2 border-gray-200 rounded-2xl flex items-center justify-between hover:border-blue-400 transition"
  >
    <span className="truncate">
      {selectedTaskId
        ? (() => {
            const selected = tasks.find(
              (t) => String(t.id) === String(selectedTaskId)
            );

            return selected
              ? `#${selected.id} — ${selected.project_id}`
              : "Select Task";
          })()
        : "Select Task"}
    </span>

    <span
      className={`text-lg transition-transform ${
        isDropdownOpen ? "rotate-180" : ""
      }`}
    >
      ▼
    </span>
  </button>

  {isDropdownOpen && (
    <div className="absolute left-0 right-0 mt-2 bg-white border border-gray-200 rounded-2xl shadow-2xl max-h-80 overflow-auto z-50 py-2">
      {tasks.length === 0 ? (
        <div className="px-4 py-6 text-center text-gray-500">
          No active tasks available
        </div>
      ) : (
        tasks.map((t) => (
          <div
            key={t.id}
            onClick={() => {
              setSelectedTaskId(String(t.id));
              setIsDropdownOpen(false);
            }}
            className={`px-4 py-3 cursor-pointer transition-all flex items-center justify-between
              ${
                String(selectedTaskId) === String(t.id)
                  ? "bg-blue-50 text-blue-700"
                  : "hover:bg-gray-50 text-gray-800"
              }`}
          >
            <div className="flex flex-col">
              <span className="font-medium">
                #{t.id} — {t.project_id}
              </span>

              <span className="text-xs text-gray-500 mt-0.5">
                Engineer: {t.engineer_name || "—"}
              </span>
              {t.subtask_list?.length > 0 && (
                <span className="text-xs text-gray-500 mt-0.5">
                  Subtasks: {t.subtask_list.map((s) => s.name).join(", ")}
                </span>
              )}
            </div>

            <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
              Active
            </span>
          </div>
        ))
      )}
    </div>
  )}
</div>
        </div>

        {/* Main Content - Compact Layout */}
        {task && (
          <div className="space-y-5">
            {/* Project Details - Collapsible & Compact */}
            {project && (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div
                  onClick={() => setShowProjectDetails(!showProjectDetails)}
                  className="px-6 py-4 flex justify-between items-center cursor-pointer hover:bg-gray-50"
                >
                  <h3 className="font-semibold text-gray-800">Project Information</h3>
                  <span className="text-blue-600 text-sm">
                    {showProjectDetails ? "▲ Hide" : "▼ Show"}
                  </span>
                </div>

                {showProjectDetails && (
                  <div className="p-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    {[
                      ["Project Title", project.project_id],
                      ["Type", project.project_type],
                      ["Country", project.country || "—"],
                      ["State", project.state || "—"],
                      ["City", project.city || "—"],
                      ["No. of Days", project.no_of_days],
                      ["Deadline", project.deadline],
                    ].map(([label, value], i) => (
                      <div key={i} className="bg-gray-50 p-3 rounded-xl">
                        <p className="text-gray-500 text-xs">{label}</p>
                        <p className="font-medium text-gray-800">{value}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* The subtasks given to this engineer */}
            {(() => {
              const list = tasks.find((x) => String(x.id) === String(selectedTaskId))?.subtask_list || [];
              if (list.length === 0) return null;
              const done = list.filter((s) => s.done).length;
              return (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <div className="flex flex-wrap gap-2 justify-between items-center mb-3">
                    <h3 className="font-semibold text-gray-800">Subtasks</h3>
                    <span className="text-sm text-gray-500">{done} of {list.length} done</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {list.map((s) => (
                      <span key={s.id}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border ${
                          s.done ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-gray-50 border-gray-200 text-gray-700"}`}>
                        {s.done ? "✓" : "○"} {s.name}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* deadline passed on a project set to stop: no new work */}
            {task?.on_hold && <OnHoldBanner hold={task.on_hold} />}

            {/* Compact Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={handleStartProject}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-2xl font-medium text-sm transition shadow-sm"
              >
                Start / Restart Shift
              </button>

              <button
                onClick={handleEndProject}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-2xl font-medium text-sm transition shadow-sm"
              >
                End / Pause Current Shift
              </button>
            </div>
            <p className="text-xs text-gray-500 -mt-2">
              Ending (pausing) the shift pauses the engineer's timer. Press Start / Restart Shift to resume it.
            </p>

            {/* Compact Subtask Log */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <div className="flex flex-wrap gap-2 justify-between items-center mb-5">
                <h3 className="text-lg font-semibold text-gray-800">Performance Log</h3>
                <button
                  onClick={refreshLogs}
                  disabled={refreshing}
                  className="px-4 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-xl flex items-center gap-1.5"
                >
                  {refreshing ? "⏳" : "↻ Refresh"}
                </button>
              </div>

              {workLogs.length === 0 ? (
                <div className="text-center py-12 text-gray-500 text-sm">
                  No subtasks performed yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 border-b">
                        <th className="p-4 text-left">Subtask</th>
                        <th className="p-4 text-left">Category</th>
                        <th className="p-4 text-left">Start</th>
                        <th className="p-4 text-left">End</th>
                        <th className="p-4 text-left">Duration</th>
                        <th className="p-4 text-left">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {workLogs.map((log, i) => (
                        <tr key={i} className="hover:bg-gray-50">
                          <td className="p-4 font-medium">{log.subtask_name}</td>
                          <td className="p-4 text-gray-600">{log.category || "—"}</td>
                          <td className="p-4 text-gray-600 text-xs">
                            {log.start_time ? new Date(log.start_time).toLocaleString() : "—"}
                          </td>
                          <td className="p-4 text-gray-600 text-xs">
                            {log.end_time ? new Date(log.end_time).toLocaleString() : "In Progress"}
                          </td>
                          <td className="p-4 font-medium text-sm">
                            {calculateDuration(log.start_time, log.end_time)}
                          </td>
                          <td className="p-4 text-gray-700 text-sm break-all">
                            {renderRemark(log.remarks)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Toast Container */}
      <div className="fixed top-6 right-6 z-50 flex flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`w-80 max-w-[90vw] bg-white rounded-2xl shadow-xl border-l-4 overflow-hidden ${
              toast.type === "success" ? "border-l-emerald-500" : "border-l-red-500"
            }`}
          >
            <div className="px-5 py-4 flex items-start gap-3">
              <div className={`text-xl mt-0.5 ${toast.type === "success" ? "text-emerald-500" : "text-red-500"}`}>●</div>
              <div className="flex-1 text-sm text-gray-700 font-medium leading-snug">
                {toast.message}
              </div>
              <button onClick={() => removeToast(toast.id)} className="text-gray-400 hover:text-gray-600 text-lg -mt-1">×</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default TaskManage;