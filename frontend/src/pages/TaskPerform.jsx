// // // import React, { useState, useEffect } from "react";
// // // import axios from "axios";
// // // import { useParams, useNavigate } from "react-router-dom";

// // // const BASE_URL = "http://localhost:8000/api";

// // // const PerformTask = () => {
// // //   const { taskId } = useParams();
// // //   const navigate = useNavigate();

// // //   const [taskBasic, setTaskBasic] = useState(null);     // from /tasks/${taskId} or your task list
// // //   const [allSubtasks, setAllSubtasks] = useState([]);
// // //   const [completedLogs, setCompletedLogs] = useState([]);
// // //   const [activeSubtask, setActiveSubtask] = useState(null);
// // //   const [selectedSubtask, setSelectedSubtask] = useState(null);
// // //   const [remarks, setRemarks] = useState("");
// // //   const [loading, setLoading] = useState(true);
// // //   const [actionLoading, setActionLoading] = useState(false);

// // //   const [isStarted, setIsStarted] = useState(false);
// // //   const [isAccepted, setIsAccepted] = useState(false);
// // //   const [acceptTime, setAcceptTime] = useState(null);
// // //   const [isCompleted, setIsCompleted] = useState(false);

// // //   const token = localStorage.getItem("token");
// // //   const headers = { Authorization: `Bearer ${token}` };
// // // useEffect(() => {
// // //   const interval = setInterval(() => {
// // //     fetchStatus();   // 🔥 MOST IMPORTANT
// // //     fetchLogs();     // update subtasks
// // //   }, 5000); // every 5 seconds

// // //   return () => clearInterval(interval);
// // // }, [taskId]);
// // //   // ================= FETCH DATA =================
// // //   const fetchTaskBasic = async () => {
// // //     try {
// // //       // Assuming you have a route to get basic task info. 
// // //       // If not, you can skip or use another endpoint.
// // //       const res = await axios.get(`${BASE_URL}/tasks/${taskId}`, { headers });
// // //       setTaskBasic(res.data);
// // //     } catch (err) {
// // //       console.error("Failed to fetch basic task", err);
// // //     }
// // //   };
// // // const fetchStatus = async () => {
// // //   try {
// // //     const res = await axios.get(`${BASE_URL}/tasks/${taskId}/status`, { headers });

// // //     setIsStarted(res.data.is_started);
// // //     setIsAccepted(res.data.is_accepted);
// // //     setAcceptTime(res.data.accept_time);

// // //   } catch (err) {
// // //     console.error("Status fetch failed", err);
// // //   }
// // // };
// // //   const fetchSubtasks = async () => {
// // //     try {
// // //       const res = await axios.get(`${BASE_URL}/tasks/${taskId}/subtasks`, { headers });
// // //       setAllSubtasks(res.data || []);
// // //     } catch (err) {
// // //       console.error(err);
// // //     }
// // //   };
// // // const handleEndProject = async () => {
// // //   if (!taskId) return;

// // //   setActionLoading(true);
// // //   try {
// // //     await axios.post(`${BASE_URL}/tasks/${taskId}/end`, {}, { headers });

// // //     alert("✅ Project ended successfully");

// // //     // 🔥 IMPORTANT: refresh status after ending
// // //     await fetchStatus();
// // //     await fetchLogs();

// // //   } catch (err) {
// // //     alert(err.response?.data?.detail || "Failed to end project");
// // //   }
// // //   setActionLoading(false);
// // // };
// // //   const fetchLogs = async () => {
// // //     try {
// // //       const res = await axios.get(`${BASE_URL}/tasks/${taskId}/subtask-logs`, { headers });
// // //       const logs = res.data || [];
// // //       setCompletedLogs(logs);

// // //       // Check if any subtask is currently active (no end_time)
// // //       const inProgress = logs.find(log => !log.end_time);
// // //       setActiveSubtask(inProgress?.subtask_name || null);

// // //       // Check if task is started (has at least one execution with start_time)
// // //        // For now we assume if logs exist or after start

// // //     } catch (err) {
// // //       console.error("Error fetching logs:", err);
// // //     }
// // //   };

// // //   // Calculate isAccepted and isCompleted from logs + logic


// // //   useEffect(() => {
// // //     const init = async () => {
// // //       setLoading(true);
// // //      await Promise.all([
// // //   fetchTaskBasic(),
// // //   fetchSubtasks(),
// // //   fetchLogs(),
// // //   fetchStatus()   // 🔥 ADD THIS
// // // ]);
// // //       setLoading(false);
// // //     };
// // //     init();
// // //   }, [taskId]);

// // //   useEffect(() => {
// // //     if (isCompleted) {
// // //       navigate(`/completed-task/${taskId}`);
// // //     }
// // //   }, [isCompleted, navigate, taskId]);

// // //   const uncompletedSubtasks = allSubtasks.filter(
// // //     st => !completedLogs.some(
// // //       log => log.subtask_name === st.subtask_name && log.end_time
// // //     )
// // //   );

// // //   const allSubtasksCompleted = allSubtasks.length > 0 && uncompletedSubtasks.length === 0;

// // //   // ================= ACTIONS =================
// // //   const handleAcceptTask = async () => {
// // //     setActionLoading(true);
// // //     try {
// // //       await axios.post(`${BASE_URL}/tasks/${taskId}/accept`, {}, { headers });
// // //       await fetchStatus();
// // //       alert("✅ Task accepted successfully!");
// // //       await fetchLogs();
// // //     } catch (err) {
// // //       alert(err.response?.data?.detail || "Failed to accept task");
// // //     }
// // //     setActionLoading(false);
// // //   };

// // //   const startSubtask = async () => {
// // //     if (!selectedSubtask) return alert("Please select a subtask");
// // //     if (!isAccepted) return alert("Please accept the task first");

// // //     const selectedObj = allSubtasks.find(s => s.id == selectedSubtask);
// // //     if (!selectedObj) return alert("Invalid subtask");

// // //     setActionLoading(true);
// // //     try {
// // //       await axios.post(
// // //         `${BASE_URL}/tasks/${taskId}/subtask/start`,
// // //         { subtask_name: selectedObj.subtask_name },
// // //         { headers }
// // //       );
// // //       await fetchLogs();
// // //       setActiveSubtask(selectedObj.subtask_name);
// // //       setSelectedSubtask(null);
// // //     } catch (err) {
// // //       alert(err.response?.data?.detail || "Failed to start subtask");
// // //     }
// // //     setActionLoading(false);
// // //   };

// // //   const endSubtask = async () => {
// // //     if (!activeSubtask || !remarks.trim()) return alert("Enter remarks");

// // //     const activeObj = allSubtasks.find(s => s.subtask_name === activeSubtask);
// // //     if (!activeObj) return alert("Subtask mapping failed");

// // //     setActionLoading(true);
// // //     try {
// // //       await axios.post(
// // //         `${BASE_URL}/tasks/${taskId}/subtask/end`,
// // //         { subtask_id: activeObj.id, remarks },
// // //         { headers }
// // //       );
// // //       await fetchLogs();
// // //       setActiveSubtask(null);
// // //       setRemarks("");
// // //       setSelectedSubtask(null);
// // //       alert("✅ Subtask completed");
// // //     } catch (err) {
// // //       alert(err.response?.data?.detail || "Failed to end subtask");
// // //     }
// // //     setActionLoading(false);
// // //   };

// // //   const completeProject = async () => {
// // //     if (!allSubtasksCompleted) {
// // //       return alert("❌ All subtasks must be completed first");
// // //     }

// // //     setActionLoading(true);
// // //     try {
// // //       await axios.post(`${BASE_URL}/tasks/${taskId}/end`, {}, { headers });
// // //       alert("🎉 Project ended successfully!");
// // //       navigate("/my-tasks");
// // //     } catch (err) {
// // //       alert(err.response?.data?.detail || "Failed to end project");
// // //     }
// // //     setActionLoading(false);
// // //   };

// // //   if (loading) return <div className="min-h-screen flex items-center justify-center text-lg">Loading task...</div>;
// // //   if (!taskBasic && allSubtasks.length === 0) return <div className="text-red-600 text-center py-20">Task not found</div>;

// // //   return (
// // //     <div className="bg-gray-100 min-h-screen p-6">
// // //       <div className="max-w-5xl mx-auto space-y-6">

// // //         <button onClick={() => navigate(-1)} className="text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1">
// // //           ← Back to My Tasks
// // //         </button>

// // //         {/* Header */}
// // //         <div className="bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-2xl p-6 shadow">
// // //           <h1 className="text-2xl font-semibold">{taskBasic?.project_id || `Task #${taskId}`}</h1>
// // //           <p className="text-blue-100 mt-1">Engineer: {taskBasic?.engineer_name || "Loading..."}</p>
// // //         </div>

// // //         {/* Accept Task Section */}
// // //         {isStarted && !isAccepted && !allSubtasksCompleted && (
// // //           <div className="bg-white rounded-2xl shadow p-6">
// // //             <h2 className="text-xl font-semibold text-gray-800 mb-4">Accept This Task</h2>
// // //             <p className="text-gray-600 mb-6">Click accept to confirm you are taking responsibility for this task.</p>
// // //             <button
// // //               onClick={handleAcceptTask}
// // //               disabled={actionLoading}
// // //               className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 text-white py-4 rounded-xl font-medium text-lg transition shadow"
// // //             >
// // //               {actionLoading ? "Accepting..." : "✅ Accept Task"}
// // //             </button>
// // //           </div>
// // //         )}

// // //         {isAccepted && (
// // //           <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-5 rounded-2xl flex items-center gap-3">
// // //             <span className="text-2xl">✅</span>
// // //             <div>
// // //               <p className="font-medium">Task Accepted</p>
// // //               <p className="text-sm">{acceptTime ? new Date(acceptTime).toLocaleString() : 'Just now'}</p>
// // //             </div>
// // //           </div>
// // //         )}

// // //         {/* Completed State */}
// // //         {allSubtasksCompleted && (
// // //           <div className="bg-green-50 border border-green-200 text-green-800 p-8 rounded-2xl text-center">
// // //             <h3 className="text-2xl font-semibold mb-2">✅ Project Completed</h3>
// // //             <p className="text-green-700">All subtasks have been completed. This project cannot be performed again.</p>
// // //           </div>
// // //         )}

// // //         {!isStarted && !allSubtasksCompleted && (
// // //           <div className="bg-amber-50 border border-amber-200 text-amber-800 px-6 py-4 rounded-xl text-sm">
// // //             This project has not been started yet. Please contact your manager to start it.
// // //           </div>
// // //         )}

// // //         {/* Perform Subtask Section - Only after Accept */}
// // //         {isAccepted && !allSubtasksCompleted && (
// // //           <div className="bg-white rounded-2xl shadow p-6">
// // //             <h2 className="text-xl font-semibold text-gray-800 mb-5">Perform Subtask</h2>

// // //             <div className="border border-gray-200 rounded-xl overflow-hidden">
// // //               <table className="w-full">
// // //                 <thead>
// // //                   <tr className="bg-gray-50 border-b">
// // //                     <th className="px-6 py-4 text-left w-16 text-sm font-medium text-gray-600">Sr No.</th>
// // //                     <th className="px-6 py-4 text-left text-sm font-medium text-gray-600">Select Subtask</th>
// // //                     <th className="px-6 py-4 text-center text-sm font-medium text-gray-600 w-48">Action</th>
// // //                     <th className="px-6 py-4 text-left text-sm font-medium text-gray-600">Remarks / Google Drive Link</th>
// // //                   </tr>
// // //                 </thead>
// // //                 <tbody>
// // //                   <tr className="hover:bg-gray-50">
// // //                     <td className="px-6 py-5 text-center font-medium text-gray-700">1</td>
// // //                     <td className="px-6 py-5">
// // //                       <select
// // //                         value={selectedSubtask}
// // //                         onChange={(e) => setSelectedSubtask(e.target.value)}
// // //                         disabled={!!activeSubtask}
// // //                         className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 text-sm"
// // //                       >
// // //                         <option value="">— Choose Subtask —</option>
// // //                         {uncompletedSubtasks.map((st) => (
// // //                           <option key={st.id} value={st.id}>
// // //                             {st.subtask_name}
// // //                           </option>
// // //                         ))}
// // //                       </select>
// // //                     </td>
// // //                     <td className="px-6 py-5 text-center">
// // //                       {!activeSubtask ? (
// // //                         <button
// // //                           onClick={startSubtask}
// // //                           disabled={!selectedSubtask || actionLoading}
// // //                           className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white py-3 rounded-lg font-medium text-sm transition"
// // //                         >
// // //                           {actionLoading ? "Starting..." : "Start Subtask"}
// // //                         </button>
// // //                       ) : (
// // //                         <button
// // //                           onClick={endSubtask}
// // //                           disabled={!remarks.trim() || actionLoading}
// // //                           className="w-full bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white py-3 rounded-lg font-medium text-sm transition"
// // //                         >
// // //                           {actionLoading ? "Ending..." : "End Subtask"}
// // //                         </button>
// // //                       )}
// // //                     </td>
// // //                     <td className="px-6 py-5">
// // //                       <input
// // //                         type="text"
// // //                         value={activeSubtask ? remarks : ""}
// // //                         onChange={(e) => setRemarks(e.target.value)}
// // //                         placeholder="Enter remarks or Google Drive link"
// // //                         disabled={!activeSubtask}
// // //                         className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 text-sm"
// // //                       />
// // //                     </td>
// // //                   </tr>
// // //                 </tbody>
// // //               </table>
// // //             </div>
// // //           </div>
// // //         )}
// // // <div className="flex justify-end">
// // //   <button
// // //     onClick={handleEndProject}
// // //   disabled={!isStarted || isCompleted || actionLoading}
// // //     className="px-10 py-3 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white font-medium rounded-xl text-sm transition shadow"
// // //   >
// // //     {actionLoading ? "Processing..." : "End Project"}
// // //   </button>
// // // </div>
// // //         {/* Completion History */}
// // //         <div className="bg-white rounded-2xl shadow p-6">
// // //           <h2 className="text-xl font-semibold text-gray-800 mb-5">Completion History</h2>
// // //           {completedLogs.filter(log => log.end_time).length === 0 ? (
// // //             <p className="text-center py-12 text-gray-500 text-sm">No subtasks completed yet.</p>
// // //           ) : (
// // //             <div className="space-y-4">
// // //               {completedLogs.filter(log => log.end_time).map((log, i) => (
// // //                 <div key={i} className="border border-gray-200 bg-gray-50 rounded-xl p-5 flex flex-col md:flex-row gap-6">
// // //                   <div className="flex-1">
// // //                     <p className="font-medium text-gray-800">{log.subtask_name}</p>
// // //                     <p className="text-sm text-gray-500 mt-1">
// // //                       {new Date(log.start_time).toLocaleString()} → {new Date(log.end_time).toLocaleString()}
// // //                     </p>
// // //                   </div>
// // //                   <div className="text-sm text-gray-600 max-w-md break-all">
// // //                     {log.remarks || "—"}
// // //                   </div>
// // //                 </div>
// // //               ))}
// // //             </div>
// // //           )}
// // //         </div>

// // //         {/* End Project Button */}
// // //         {allSubtasksCompleted && (
// // //           <div className="flex justify-end">
// // //             <button
// // //               onClick={completeProject}
// // //               disabled={actionLoading}
// // //               className="px-10 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium rounded-xl text-sm transition shadow"
// // //             >
// // //               {actionLoading ? "Processing..." : "End Project"}
// // //             </button>
// // //           </div>
// // //         )}
// // //       </div>
// // //     </div>
// // //   );
// // // };

// // // export default PerformTask;
// // import React, { useState, useEffect } from "react";
// // import axios from "axios";
// // import { useParams, useNavigate } from "react-router-dom";

// // const BASE_URL = "/api";

// // const PerformTask = () => {
// //   const { taskId } = useParams();
// //   const navigate = useNavigate();

// //   const [taskBasic, setTaskBasic] = useState(null);
// //   const [allSubtasks, setAllSubtasks] = useState([]);
// //   const [completedLogs, setCompletedLogs] = useState([]);
// //   const [activeSubtask, setActiveSubtask] = useState(null);
// //   const [selectedSubtask, setSelectedSubtask] = useState(null);
// //   const [remarks, setRemarks] = useState("");
// //   const [loading, setLoading] = useState(true);
// //   const [actionLoading, setActionLoading] = useState(false);

// //   const [isStarted, setIsStarted] = useState(false);
// //   const [isAccepted, setIsAccepted] = useState(false);
// //   const [acceptTime, setAcceptTime] = useState(null);
// //   const [isCompleted, setIsCompleted] = useState(false);

// //   const token = localStorage.getItem("token");
// //   const headers = { Authorization: `Bearer ${token}` };

// //   // Auto refresh
// //   useEffect(() => {
// //     const interval = setInterval(() => {
// //       fetchStatus();
// //       fetchLogs();
// //     }, 5000);
// //     return () => clearInterval(interval);
// //   }, [taskId]);

// //   const fetchTaskBasic = async () => {
// //     try {
// //       const res = await axios.get(`${BASE_URL}/tasks/${taskId}`, { headers });
// //       setTaskBasic(res.data);
// //     } catch (err) {
// //       console.error("Failed to fetch basic task", err);
// //     }
// //   };

// //   const fetchStatus = async () => {
// //     try {
// //       const res = await axios.get(`${BASE_URL}/tasks/${taskId}/status`, { headers });
// //       setIsStarted(res.data.is_started);
// //       setIsAccepted(res.data.is_accepted);
// //       setAcceptTime(res.data.accept_time);
// //     } catch (err) {
// //       console.error("Status fetch failed", err);
// //     }
// //   };

// //   const fetchSubtasks = async () => {
// //     try {
// //       const res = await axios.get(`${BASE_URL}/tasks/${taskId}/subtasks`, { headers });
// //       setAllSubtasks(res.data || []);
// //     } catch (err) {
// //       console.error(err);
// //     }
// //   };

// //   const fetchLogs = async () => {
// //     try {
// //       const res = await axios.get(`${BASE_URL}/tasks/${taskId}/subtask-logs`, { headers });
// //       const logs = res.data || [];
// //       setCompletedLogs(logs);

// //       const inProgress = logs.find(log => !log.end_time);
// //       setActiveSubtask(inProgress?.subtask_name || null);
// //     } catch (err) {
// //       console.error("Error fetching logs:", err);
// //     }
// //   };

// //   useEffect(() => {
// //     const init = async () => {
// //       setLoading(true);
// //       await Promise.all([fetchTaskBasic(), fetchSubtasks(), fetchLogs(), fetchStatus()]);
// //       setLoading(false);
// //     };
// //     init();
// //   }, [taskId]);

// //   useEffect(() => {
// //     if (isCompleted) {
// //       navigate(`/completed-task/${taskId}`);
// //     }
// //   }, [isCompleted, navigate, taskId]);

// //   const uncompletedSubtasks = allSubtasks.filter(
// //     st => !completedLogs.some(log => log.subtask_name === st.subtask_name && log.end_time)
// //   );

// //   const allSubtasksCompleted = allSubtasks.length > 0 && uncompletedSubtasks.length === 0;

// //   // ================= ACTIONS =================
// //   const handleAcceptTask = async () => {
// //     setActionLoading(true);
// //     try {
// //       await axios.post(`${BASE_URL}/tasks/${taskId}/accept`, {}, { headers });
// //       await fetchStatus();
// //       await fetchLogs();
// //     } catch (err) {
// //       alert(err.response?.data?.detail || "Failed to accept task");
// //     }
// //     setActionLoading(false);
// //   };

// //   const startSubtask = async () => {
// //     if (!selectedSubtask) return alert("Please select a subtask");
// //     if (!isAccepted) return alert("Please accept the task first");

// //     const selectedObj = allSubtasks.find(s => s.id == selectedSubtask);
// //     if (!selectedObj) return alert("Invalid subtask");

// //     setActionLoading(true);
// //     try {
// //       await axios.post(
// //         `${BASE_URL}/tasks/${taskId}/subtask/start`,
// //         { subtask_name: selectedObj.subtask_name },
// //         { headers }
// //       );
// //       await fetchLogs();
// //       setActiveSubtask(selectedObj.subtask_name);
// //       setSelectedSubtask(null);
// //     } catch (err) {
// //       alert(err.response?.data?.detail || "Failed to start subtask");
// //     }
// //     setActionLoading(false);
// //   };

// //   const endSubtask = async () => {
// //     if (!activeSubtask || !remarks.trim()) return alert("Enter remarks");

// //     const activeObj = allSubtasks.find(s => s.subtask_name === activeSubtask);
// //     if (!activeObj) return alert("Subtask mapping failed");

// //     setActionLoading(true);
// //     try {
// //       await axios.post(
// //         `${BASE_URL}/tasks/${taskId}/subtask/end`,
// //         { subtask_id: activeObj.id, remarks },
// //         { headers }
// //       );
// //       await fetchLogs();
// //       setActiveSubtask(null);
// //       setRemarks("");
// //       setSelectedSubtask(null);
// //     } catch (err) {
// //       alert(err.response?.data?.detail || "Failed to end subtask");
// //     }
// //     setActionLoading(false);
// //   };

// //   const handleEndProject = async () => {
// //     if (!taskId) return;
// //     setActionLoading(true);
// //     try {
// //       await axios.post(`${BASE_URL}/tasks/${taskId}/end`, {}, { headers });
// //       await fetchStatus();
// //       await fetchLogs();
// //     } catch (err) {
// //       alert(err.response?.data?.detail || "Failed to end project");
// //     }
// //     setActionLoading(false);
// //   };

// //   if (loading) return <div className="min-h-screen flex items-center justify-center text-lg">Loading task...</div>;

// //   return (
// //     <div className="min-h-screen p-6 relative z-10">      <div className="max-w-5xl mx-auto space-y-6">

// //         {/* Back Button */}
// //         <button 
// //           onClick={() => navigate(-1)} 
// //           className="text-gray-600 hover:text-gray-900 font-medium flex items-center gap-2 transition"
// //         >
// //           ← Back to Dashboard
// //         </button>

// //         {/* Task Header */}
// //         <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
// //           <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
// //             <div>
// //               <h1 className="text-3xl font-semibold text-gray-900">
// //                 #{taskBasic?.project_id || taskId}
// //               </h1>
// //               <p className="text-gray-500 mt-1">Engineer: {taskBasic?.engineer_name || "—"}</p>
// //             </div>

// //             {/* Compact Accept Button */}
// //             {isStarted && !isAccepted && !allSubtasksCompleted && (
// //               <button
// //                 onClick={handleAcceptTask}
// //                 disabled={actionLoading}
// //                 className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 text-white text-sm font-semibold rounded-xl transition flex items-center gap-2"
// //               >
// //                 {actionLoading ? "Accepting..." : "✅ Accept Task"}
// //               </button>
// //             )}
// //           </div>
// //         </div>

// //         {/* Status Indicators */}
// //         <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
// //           <div className={`bg-white border rounded-2xl p-4 flex items-center gap-3 ${isStarted ? 'border-green-200' : 'border-gray-200'}`}>
// //             <div className={`w-3 h-3 rounded-full ${isStarted ? 'bg-green-500' : 'bg-gray-300'}`} />
// //             <div>
// //               <p className="text-sm text-gray-500">Status</p>
// //               <p className="font-medium">{isStarted ? "In Progress" : "Not Started"}</p>
// //             </div>
// //           </div>

// //           <div className={`bg-white border rounded-2xl p-4 flex items-center gap-3 ${isAccepted ? 'border-emerald-200' : 'border-gray-200'}`}>
// //             <div className={`w-3 h-3 rounded-full ${isAccepted ? 'bg-emerald-500' : 'bg-gray-300'}`} />
// //             <div>
// //               <p className="text-sm text-gray-500">Acceptance</p>
// //               <p className="font-medium">{isAccepted ? "Accepted" : "Pending"}</p>
// //             </div>
// //           </div>

// //           <div className="bg-white border border-gray-200 rounded-2xl p-4 flex items-center gap-3">
// //             <div className="w-3 h-3 rounded-full bg-amber-500" />
// //             <div>
// //               <p className="text-sm text-gray-500">Subtasks</p>
// //               <p className="font-medium">{`${uncompletedSubtasks.length} remaining`}</p>
// //             </div>
// //           </div>
// //         </div>

// //         {/* Subtask Perform Area */}
// //         {isAccepted && !allSubtasksCompleted && (
// //           <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
// //             <h2 className="text-xl font-semibold mb-5">Perform Subtask</h2>

// //             <div className="border border-gray-200 rounded-xl overflow-hidden">
// //               <table className="w-full">
// //                 <thead>
// //                   <tr className="bg-gray-50 border-b">
// //                     <th className="px-6 py-4 text-left text-sm font-medium text-gray-600">Subtask</th>
// //                     <th className="px-6 py-4 text-center text-sm font-medium text-gray-600 w-52">Action</th>
// //                     <th className="px-6 py-4 text-left text-sm font-medium text-gray-600">Remarks / Link</th>
// //                   </tr>
// //                 </thead>
// //                 <tbody>
// //                   <tr className="hover:bg-gray-50">
// //                     <td className="px-6 py-5">
// //                       <select
// //                         value={selectedSubtask || ""}
// //                         onChange={(e) => setSelectedSubtask(e.target.value)}
// //                         disabled={!!activeSubtask}
// //                         className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
// //                       >
// //                         <option value="">— Select Subtask —</option>
// //                         {uncompletedSubtasks.map((st) => (
// //                           <option key={st.id} value={st.id}>
// //                             {st.subtask_name}
// //                           </option>
// //                         ))}
// //                       </select>
// //                     </td>

// //                     <td className="px-6 py-5 text-center">
// //                       {!activeSubtask ? (
// //                         <button
// //                           onClick={startSubtask}
// //                           disabled={!selectedSubtask || actionLoading}
// //                           className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white py-3 rounded-xl font-medium text-sm transition"
// //                         >
// //                           {actionLoading ? "Starting..." : "Start"}
// //                         </button>
// //                       ) : (
// //                         <button
// //                           onClick={endSubtask}
// //                           disabled={!remarks.trim() || actionLoading}
// //                           className="w-full bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white py-3 rounded-xl font-medium text-sm transition"
// //                         >
// //                           {actionLoading ? "Ending..." : "End Subtask"}
// //                         </button>
// //                       )}
// //                     </td>

// //                     <td className="px-6 py-5">
// //                       <input
// //                         type="text"
// //                         value={remarks}
// //                         onChange={(e) => setRemarks(e.target.value)}
// //                         placeholder="Enter remarks or Google Drive link"
// //                         disabled={!activeSubtask}
// //                         className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
// //                       />
// //                     </td>
// //                   </tr>
// //                 </tbody>
// //               </table>
// //             </div>
// //           </div>
// //         )}

// //         {/* End Project Button */}
// //         <div className="flex justify-end">
// //           <button
// //             onClick={handleEndProject}
// //             disabled={!isStarted || actionLoading}
// //             className="px-8 py-3 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white font-medium rounded-xl text-sm transition"
// //           >
// //             {actionLoading ? "Processing..." : "End Project"}
// //           </button>
// //         </div>

// //         {/* Completion History */}
// //         <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
// //           <h2 className="text-xl font-semibold mb-5">Completion History</h2>
          
// //           {completedLogs.filter(log => log.end_time).length === 0 ? (
// //             <p className="text-center py-12 text-gray-500">No subtasks completed yet.</p>
// //           ) : (
// //             <div className="overflow-x-auto">
// //               <table className="w-full">
// //                 <thead>
// //                   <tr className="bg-gray-50 border-b">
// //                     <th className="px-6 py-4 text-left text-sm font-medium text-gray-600">Subtask</th>
// //                     <th className="px-6 py-4 text-left text-sm font-medium text-gray-600">Start Time</th>
// //                     <th className="px-6 py-4 text-left text-sm font-medium text-gray-600">End Time</th>
// //                     <th className="px-6 py-4 text-left text-sm font-medium text-gray-600">Duration</th>
// //                     <th className="px-6 py-4 text-left text-sm font-medium text-gray-600">Remarks</th>
// //                   </tr>
// //                 </thead>
// //                 <tbody className="divide-y divide-gray-100">
// //                   {completedLogs.filter(log => log.end_time).map((log, i) => (
// //                     <tr key={i} className="hover:bg-gray-50">
// //                       <td className="px-6 py-4 font-medium">{log.subtask_name}</td>
// //                       <td className="px-6 py-4 text-sm text-gray-600">
// //                         {new Date(log.start_time).toLocaleString()}
// //                       </td>
// //                       <td className="px-6 py-4 text-sm text-gray-600">
// //                         {new Date(log.end_time).toLocaleString()}
// //                       </td>
// //                       <td className="px-6 py-4 text-sm font-medium">
// //                         {log.duration_hours ? `${log.duration_hours} hrs` : "—"}
// //                       </td>
// //                       <td className="px-6 py-4 text-sm text-gray-700 break-all">
// //                         {log.remarks || "—"}
// //                       </td>
// //                     </tr>
// //                   ))}
// //                 </tbody>
// //               </table>
// //             </div>
// //           )}
// //         </div>
// //       </div>
// //     </div>
// //   );
// // };

// // export default PerformTask;
// import React, { useState, useEffect } from "react";
// import axios from "axios";
// import { useParams, useNavigate } from "react-router-dom";

// const BASE_URL = "/api";

// const PerformTask = () => {
//   const { taskId } = useParams();
//   const navigate = useNavigate();

//   const [taskBasic, setTaskBasic] = useState(null);
//   const [allSubtasks, setAllSubtasks] = useState([]);
//   const [completedLogs, setCompletedLogs] = useState([]);
//   const [activeSubtask, setActiveSubtask] = useState(null);
//   const [selectedSubtask, setSelectedSubtask] = useState(null);
//   const [remarks, setRemarks] = useState("");
//   const [loading, setLoading] = useState(true);
//   const [actionLoading, setActionLoading] = useState(false);

//   const [isStarted, setIsStarted] = useState(false);
//   const [isAccepted, setIsAccepted] = useState(false);
//   const [acceptTime, setAcceptTime] = useState(null);
//   const [isCompleted, setIsCompleted] = useState(false);

//   const token = localStorage.getItem("token");
//   const headers = { Authorization: `Bearer ${token}` };

//   // Auto refresh
//   useEffect(() => {
//     const interval = setInterval(() => {
//       fetchStatus();
//       fetchLogs();
//     }, 5000);
//     return () => clearInterval(interval);
//   }, [taskId]);

//   const fetchTaskBasic = async () => {
//     try {
//       const res = await axios.get(`${BASE_URL}/tasks/${taskId}`, { headers });
//       setTaskBasic(res.data);
//     } catch (err) {
//       console.error("Failed to fetch basic task", err);
//     }
//   };

//   const fetchStatus = async () => {
//     try {
//       const res = await axios.get(`${BASE_URL}/tasks/${taskId}/status`, { headers });
//       setIsStarted(res.data.is_started);
//       setIsAccepted(res.data.is_accepted);
//       setAcceptTime(res.data.accept_time);
//     } catch (err) {
//       console.error("Status fetch failed", err);
//     }
//   };

//   const fetchSubtasks = async () => {
//     try {
//       const res = await axios.get(`${BASE_URL}/tasks/${taskId}/subtasks`, { headers });
//       setAllSubtasks(res.data || []);
//     } catch (err) {
//       console.error(err);
//     }
//   };

//   const fetchLogs = async () => {
//     try {
//       const res = await axios.get(`${BASE_URL}/tasks/${taskId}/subtask-logs`, { headers });
//       const logs = res.data || [];
//       setCompletedLogs(logs);

//       const inProgress = logs.find(log => !log.end_time);
//       setActiveSubtask(inProgress?.subtask_name || null);
//     } catch (err) {
//       console.error("Error fetching logs:", err);
//     }
//   };

//   useEffect(() => {
//     const init = async () => {
//       setLoading(true);
//       await Promise.all([fetchTaskBasic(), fetchSubtasks(), fetchLogs(), fetchStatus()]);
//       setLoading(false);
//     };
//     init();
//   }, [taskId]);

//   useEffect(() => {
//     if (isCompleted) {
//       navigate(`/completed-task/${taskId}`);
//     }
//   }, [isCompleted, navigate, taskId]);

//   const uncompletedSubtasks = allSubtasks.filter(
//     st => !completedLogs.some(log => log.subtask_name === st.subtask_name && log.end_time)
//   );

//   const allSubtasksCompleted = allSubtasks.length > 0 && uncompletedSubtasks.length === 0;

//   // ================= ACTIONS =================
//   const handleAcceptTask = async () => {
//     setActionLoading(true);
//     try {
//       await axios.post(`${BASE_URL}/tasks/${taskId}/accept`, {}, { headers });
//       await fetchStatus();
//       await fetchLogs();
//     } catch (err) {
//       alert(err.response?.data?.detail || "Failed to accept task");
//     }
//     setActionLoading(false);
//   };

//   const startSubtask = async () => {
//     if (!selectedSubtask) return alert("Please select a subtask");
//     if (!isAccepted) return alert("Please accept the task first");

//     const selectedObj = allSubtasks.find(s => s.id == selectedSubtask);
//     if (!selectedObj) return alert("Invalid subtask");

//     setActionLoading(true);
//     try {
//       await axios.post(
//         `${BASE_URL}/tasks/${taskId}/subtask/start`,
//         { subtask_name: selectedObj.subtask_name },
//         { headers }
//       );
//       await fetchLogs();
//       setActiveSubtask(selectedObj.subtask_name);
//       setSelectedSubtask(null);
//     } catch (err) {
//       alert(err.response?.data?.detail || "Failed to start subtask");
//     }
//     setActionLoading(false);
//   };

//   const endSubtask = async () => {
//     if (!activeSubtask || !remarks.trim()) return alert("Enter remarks");

//     const activeObj = allSubtasks.find(s => s.subtask_name === activeSubtask);
//     if (!activeObj) return alert("Subtask mapping failed");

//     setActionLoading(true);
//     try {
//       await axios.post(
//         `${BASE_URL}/tasks/${taskId}/subtask/end`,
//         { subtask_id: activeObj.id, remarks },
//         { headers }
//       );
//       await fetchLogs();
//       setActiveSubtask(null);
//       setRemarks("");
//       setSelectedSubtask(null);
//     } catch (err) {
//       alert(err.response?.data?.detail || "Failed to end subtask");
//     }
//     setActionLoading(false);
//   };

//   const handleEndProject = async () => {
//     if (!taskId) return;
//     setActionLoading(true);
//     try {
//       await axios.post(`${BASE_URL}/tasks/${taskId}/end`, {}, { headers });
//       await fetchStatus();
//       await fetchLogs();
//     } catch (err) {
//       alert(err.response?.data?.detail || "Failed to end project");
//     }
//     setActionLoading(false);
//   };

//   if (loading) return <div className="min-h-screen flex items-center justify-center text-lg">Loading task...</div>;

//   return (
//     <div className="min-h-screen p-6 relative z-10 bg-gray-50">
//       <div className="max-w-5xl mx-auto space-y-6">

//         {/* Back Button */}
//         <button 
//           onClick={() => navigate(-1)} 
//           className="text-gray-600 hover:text-gray-900 font-medium flex items-center gap-2 transition"
//         >
//           ← Back to My Tasks
//         </button>

//         {/* Task Header - Matching TaskManage Style */}
//         <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
//           <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
//             <div>
//               <h1 className="text-3xl font-semibold text-gray-900">
//                 #{taskBasic?.project_id || taskId}
//               </h1>
//               <p className="text-gray-500 mt-1">Engineer: {taskBasic?.engineer_name || "—"}</p>
//             </div>

//             {/* Compact Accept Button - No Emoji */}
//             {isStarted && !isAccepted && !allSubtasksCompleted && (
//               <button
//                 onClick={handleAcceptTask}
//                 disabled={actionLoading}
//                 className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 text-white text-sm font-semibold rounded-xl transition"
//               >
//                 {actionLoading ? "Accepting..." : "Accept Task"}
//               </button>
//             )}
//           </div>
//         </div>

//         {/* Status Indicators */}
//         <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
//           <div className={`bg-white border rounded-2xl p-4 flex items-center gap-3 ${isStarted ? 'border-green-200' : 'border-gray-200'}`}>
//             <div className={`w-3 h-3 rounded-full ${isStarted ? 'bg-green-500' : 'bg-gray-300'}`} />
//             <div>
//               <p className="text-sm text-gray-500">Status</p>
//               <p className="font-medium">{isStarted ? "In Progress" : "Not Started"}</p>
//             </div>
//           </div>

//           <div className={`bg-white border rounded-2xl p-4 flex items-center gap-3 ${isAccepted ? 'border-emerald-200' : 'border-gray-200'}`}>
//             <div className={`w-3 h-3 rounded-full ${isAccepted ? 'bg-emerald-500' : 'bg-gray-300'}`} />
//             <div>
//               <p className="text-sm text-gray-500">Acceptance</p>
//               <p className="font-medium">{isAccepted ? "Accepted" : "Pending"}</p>
//             </div>
//           </div>

//           <div className="bg-white border border-gray-200 rounded-2xl p-4 flex items-center gap-3">
//             <div className="w-3 h-3 rounded-full bg-amber-500" />
//             <div>
//               <p className="text-sm text-gray-500">Subtasks</p>
//               <p className="font-medium">{`${uncompletedSubtasks.length} remaining`}</p>
//             </div>
//           </div>
//         </div>

//         {/* Subtask Perform Area */}
//         {isAccepted && !allSubtasksCompleted && (
//           <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
//             <h2 className="text-xl font-semibold mb-5">Perform Subtask</h2>

//             <div className="border border-gray-200 rounded-xl overflow-hidden">
//               <table className="w-full">
//                 <thead>
//                   <tr className="bg-gray-50 border-b">
//                     <th className="px-6 py-4 text-left text-sm font-medium text-gray-600">Subtask</th>
//                     <th className="px-6 py-4 text-center text-sm font-medium text-gray-600 w-52">Action</th>
//                     <th className="px-6 py-4 text-left text-sm font-medium text-gray-600">Remarks / Link</th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   <tr className="hover:bg-gray-50">
//                     <td className="px-6 py-5">
//                       <select
//                         value={selectedSubtask || ""}
//                         onChange={(e) => setSelectedSubtask(e.target.value)}
//                         disabled={!!activeSubtask}
//                         className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
//                       >
//                         <option value="">— Select Subtask —</option>
//                         {uncompletedSubtasks.map((st) => (
//                           <option key={st.id} value={st.id}>
//                             {st.subtask_name}
//                           </option>
//                         ))}
//                       </select>
//                     </td>

//                     <td className="px-6 py-5 text-center">
//                       {!activeSubtask ? (
//                         <button
//                           onClick={startSubtask}
//                           disabled={!selectedSubtask || actionLoading}
//                           className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white py-3 rounded-xl font-medium text-sm transition"
//                         >
//                           {actionLoading ? "Starting..." : "Start"}
//                         </button>
//                       ) : (
//                         <button
//                           onClick={endSubtask}
//                           disabled={!remarks.trim() || actionLoading}
//                           className="w-full bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white py-3 rounded-xl font-medium text-sm transition"
//                         >
//                           {actionLoading ? "Ending..." : "End Subtask"}
//                         </button>
//                       )}
//                     </td>

//                     <td className="px-6 py-5">
//                       <input
//                         type="text"
//                         value={remarks}
//                         onChange={(e) => setRemarks(e.target.value)}
//                         placeholder="Enter remarks or Google Drive link"
//                         disabled={!activeSubtask}
//                         className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
//                       />
//                     </td>
//                   </tr>
//                 </tbody>
//               </table>
//             </div>
//           </div>
//         )}

//         {/* End Project Button */}
//         <div className="flex justify-end">
//           <button
//             onClick={handleEndProject}
//             disabled={!isStarted || actionLoading}
//             className="px-8 py-3 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white font-medium rounded-xl text-sm transition"
//           >
//             {actionLoading ? "Processing..." : "End Project"}
//           </button>
//         </div>

//         {/* Completion History */}
//         <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
//           <h2 className="text-xl font-semibold mb-5">Completion History</h2>
          
//           {completedLogs.filter(log => log.end_time).length === 0 ? (
//             <p className="text-center py-12 text-gray-500">No subtasks completed yet.</p>
//           ) : (
//             <div className="overflow-x-auto">
//               <table className="w-full">
//                 <thead>
//                   <tr className="bg-gray-50 border-b">
//                     <th className="px-6 py-4 text-left text-sm font-medium text-gray-600">Subtask</th>
//                     <th className="px-6 py-4 text-left text-sm font-medium text-gray-600">Start Time</th>
//                     <th className="px-6 py-4 text-left text-sm font-medium text-gray-600">End Time</th>
//                     <th className="px-6 py-4 text-left text-sm font-medium text-gray-600">Duration</th>
//                     <th className="px-6 py-4 text-left text-sm font-medium text-gray-600">Remarks</th>
//                   </tr>
//                 </thead>
//                 <tbody className="divide-y divide-gray-100">
//                   {completedLogs.filter(log => log.end_time).map((log, i) => (
//                     <tr key={i} className="hover:bg-gray-50">
//                       <td className="px-6 py-4 font-medium">{log.subtask_name}</td>
//                       <td className="px-6 py-4 text-sm text-gray-600">
//                         {new Date(log.start_time).toLocaleString()}
//                       </td>
//                       <td className="px-6 py-4 text-sm text-gray-600">
//                         {new Date(log.end_time).toLocaleString()}
//                       </td>
//                       <td className="px-6 py-4 text-sm font-medium">
//                         {log.duration_hours ? `${log.duration_hours} hrs` : "—"}
//                       </td>
//                       <td className="px-6 py-4 text-sm text-gray-700 break-all">
//                         {log.remarks || "—"}
//                       </td>
//                     </tr>
//                   ))}
//                 </tbody>
//               </table>
//             </div>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// };

// export default PerformTask;

import React, { useState, useEffect } from "react";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";
import { sendLocation, useLocationPings } from "../utils/location";
import { TimerBadge, CustomerDeadline, WorkStatusBadge, OnHoldBanner } from "../components/TaskTimer";
import { DocumentsButton } from "../components/DocumentsModal";
import { formatHours } from "../utils/duration";

const BASE_URL = "/api";

const PerformTask = () => {
  const { taskId } = useParams();
  const navigate = useNavigate();

  const [taskBasic, setTaskBasic] = useState(null);
  const [allSubtasks, setAllSubtasks] = useState([]);
  const [completedLogs, setCompletedLogs] = useState([]);
  const [activeSubtask, setActiveSubtask] = useState(null);
  const [selectedSubtask, setSelectedSubtask] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [isStarted, setIsStarted] = useState(false);
  const [isAccepted, setIsAccepted] = useState(false);
  const [acceptTime, setAcceptTime] = useState(null);
  const [isCompleted, setIsCompleted] = useState(false);
  // Deadline, timer, completion state and which subtasks count as done (from the server)
  const [overview, setOverview] = useState(null);
  const [doneNote, setDoneNote] = useState("");
  const [docFiles, setDocFiles] = useState([]);       // files chosen, sent with "I have completed"
  const DOC_ACCEPT = ".pdf,.doc,.docx,.xls,.xlsx,.csv,.jpg,.jpeg,.png";

  const token = localStorage.getItem("token");
  const headers = { Authorization: `Bearer ${token}` };

  // Live location: every 2 minutes while this page is open and the task is running
  useLocationPings(taskId, isStarted && !isCompleted);

  // Auto refresh
  useEffect(() => {
    const interval = setInterval(() => {
      fetchStatus();
      fetchLogs();
      fetchOverview();
    }, 5000);
    return () => clearInterval(interval);
  }, [taskId]);

  const fetchTaskBasic = async () => {
    try {
      const res = await axios.get(`${BASE_URL}/tasks/${taskId}`, { headers });
      setTaskBasic(res.data);
    } catch (err) {
      console.error("Failed to fetch basic task", err);
    }
  };

  const fetchStatus = async () => {
    try {
      const res = await axios.get(`${BASE_URL}/tasks/${taskId}/status`, { headers });
      setIsStarted(res.data.is_started);
      setIsAccepted(res.data.is_accepted);
      setAcceptTime(res.data.accept_time);
    } catch (err) {
      console.error("Status fetch failed", err);
    }
  };

  const fetchOverview = async () => {
    try {
      const res = await axios.get(`${BASE_URL}/tasks/${taskId}/overview`, { headers });
      setOverview(res.data);
      setIsCompleted(res.data.work_status === "completed");
    } catch (err) {
      console.error("Overview fetch failed", err);
    }
  };

  const fetchSubtasks = async () => {
    try {
      const res = await axios.get(`${BASE_URL}/tasks/${taskId}/subtasks`, { headers });
      setAllSubtasks(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await axios.get(`${BASE_URL}/tasks/${taskId}/subtask-logs`, { headers });
      const logs = res.data || [];
      setCompletedLogs(logs);

      const inProgress = logs.find(log => !log.end_time);
      setActiveSubtask(inProgress ? (inProgress.subtask_id ?? inProgress.subtask_name) : null);
    } catch (err) {
      console.error("Error fetching logs:", err);
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchTaskBasic(), fetchSubtasks(), fetchLogs(), fetchStatus(), fetchOverview()]);
      setLoading(false);
    };
    init();
  }, [taskId]);

  useEffect(() => {
    if (isCompleted) {
      navigate(`/completed-task/${taskId}`);
    }
  }, [isCompleted, navigate, taskId]);

  // The server knows which subtasks count as done (rework subtasks must be done again)
  const doneIds = new Set((overview?.subtasks || []).filter(s => s.done).map(s => s.id));
  const uncompletedSubtasks = overview
    ? allSubtasks.filter(st => !doneIds.has(st.id))
    : allSubtasks.filter(st => !completedLogs.some(log => log.subtask_name === st.subtask_name && log.end_time));
  const reworkIds = new Set((overview?.subtasks || []).filter(s => s.rework).map(s => s.id));

  const allSubtasksCompleted = allSubtasks.length > 0 && uncompletedSubtasks.length === 0;
  const workStatus = overview?.work_status;
  const waitingForReview = workStatus === "submitted";
  const activeObj = allSubtasks.find(s => s.id === activeSubtask || s.subtask_name === activeSubtask);

  const handleComplete = async () => {
    if (!window.confirm("Send this task to your member as completed?")) return;
    setActionLoading(true);
    try {
      if (docFiles.length) {                       // documents first, then "I have completed"
        const fd = new FormData();
        docFiles.forEach((f) => fd.append("files", f));
        await axios.post(`${BASE_URL}/tasks/${taskId}/documents`, fd, { headers });
        setDocFiles([]);
      }
      await axios.post(`${BASE_URL}/tasks/${taskId}/complete`, { note: doneNote }, { headers });
      sendLocation(taskId, "task_end");
      setDoneNote("");
      await Promise.all([fetchStatus(), fetchLogs(), fetchOverview()]);
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to mark the task completed");
    }
    setActionLoading(false);
  };

  // Take back "I have completed" while the member has not reviewed it yet
  const handleCancelComplete = async () => {
    if (!window.confirm("Cancel 'I have completed'? The task comes back to you.")) return;
    setActionLoading(true);
    try {
      const res = await axios.post(`${BASE_URL}/tasks/${taskId}/complete/cancel`, {}, { headers });
      alert(res.data?.message || "Completion cancelled");
      await Promise.all([fetchStatus(), fetchLogs(), fetchOverview()]);
    } catch (err) {
      alert(err.response?.data?.detail || "Could not cancel");
    }
    setActionLoading(false);
  };

  // ================= ACTIONS =================
  const handleAcceptTask = async () => {
    setActionLoading(true);
    try {
      await axios.post(`${BASE_URL}/tasks/${taskId}/accept`, {}, { headers });
      sendLocation(taskId, "task_start");
      await fetchStatus();
      await fetchLogs();
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to accept task");
    }
    setActionLoading(false);
  };

  const startSubtask = async () => {
    if (!selectedSubtask) return alert("Please select a subtask");
    if (!isAccepted) return alert("Please accept the task first");

    const selectedObj = allSubtasks.find(s => s.id == selectedSubtask);
    if (!selectedObj) return alert("Invalid subtask");

    setActionLoading(true);
    try {
      await axios.post(
        `${BASE_URL}/tasks/${taskId}/subtask/start`,
        { subtask_id: selectedObj.id, subtask_name: selectedObj.subtask_name },
        { headers }
      );
      sendLocation(taskId, "subtask_start");
      await fetchLogs();
      setActiveSubtask(selectedObj.id);
      setSelectedSubtask(null);
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to start subtask");
    }
    setActionLoading(false);
  };

  const endSubtask = async () => {
    if (!activeSubtask || !remarks.trim()) return alert("Enter remarks");

    if (!activeObj) return alert("Subtask mapping failed");

    setActionLoading(true);
    try {
      await axios.post(
        `${BASE_URL}/tasks/${taskId}/subtask/end`,
        { subtask_id: activeObj.id, remarks },
        { headers }
      );
      sendLocation(taskId, "subtask_end");
      await Promise.all([fetchLogs(), fetchOverview()]);
      setActiveSubtask(null);
      setRemarks("");
      setSelectedSubtask(null);
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to end subtask");
    }
    setActionLoading(false);
  };

  const handleEndProject = async () => {
    if (!taskId) return;
    setActionLoading(true);
    try {
      await axios.post(`${BASE_URL}/tasks/${taskId}/end`, {}, { headers });
      sendLocation(taskId, "task_end");
      await fetchStatus();
      await fetchLogs();
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to end project");
    }
    setActionLoading(false);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-lg">Loading task...</div>;

  return (
    <div className="min-h-full p-1 sm:p-4 lg:p-6 relative z-10 bg-gray-50">
      <div className="max-w-5xl mx-auto space-y-6">

        {/* Back Button */}
        <button 
          onClick={() => navigate(-1)} 
          className="text-gray-600 hover:text-gray-900 font-medium flex items-center gap-2 transition"
        >
          ← Back to My Tasks
        </button>

        {/* Task Header - Matching TaskManage Style */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-semibold text-gray-900">
                {taskBasic?.project_id || `#${taskId}`}
              </h1>
              <p className="text-gray-500 mt-1">Engineer: {taskBasic?.engineer_name || "—"}</p>
              {overview && (
                <div className="flex flex-wrap items-center gap-3 mt-3">
                  <WorkStatusBadge status={workStatus} />
                  <TimerBadge timer={overview.timer} />
                  <CustomerDeadline date={overview.customer_deadline} was={overview.customer_deadline_was} onHold={!!overview.on_hold} />
                </div>
              )}
              {overview?.on_hold && <div className="mt-4"><OnHoldBanner hold={overview.on_hold} /></div>}
              {/* documents for the work: the project's files and the member's files for this task */}
              {overview && (overview.documents?.length > 0 || overview.task_documents?.length > 0) && (
                <div className="mt-4 bg-blue-50 border border-blue-200 rounded-xl p-4">
                  <p className="text-sm font-semibold text-blue-900 mb-2">📂 Project documents</p>
                  <div className="flex flex-wrap gap-2">
                    {[...(overview.documents || []), ...(overview.task_documents || [])].map((d, i) => (
                      <a key={d.url + i} href={d.url} target="_blank" rel="noreferrer" download={d.name}
                        className="inline-flex items-center gap-1.5 bg-white border border-blue-200 hover:bg-blue-100 text-blue-700 px-3 py-1.5 rounded-lg text-sm">
                        📎 {d.name}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Compact Accept Button - No Emoji */}
            {isStarted && !isAccepted && !allSubtasksCompleted && (
              <button
                onClick={handleAcceptTask}
                disabled={actionLoading}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 text-white text-sm font-semibold rounded-xl transition"
              >
                {actionLoading ? "Accepting..." : "Accept Task"}
              </button>
            )}
          </div>
        </div>

        {/* Status Indicators */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className={`bg-white border rounded-2xl p-4 flex items-center gap-3 ${isStarted ? 'border-green-200' : 'border-gray-200'}`}>
            <div className={`w-3 h-3 rounded-full ${isStarted ? 'bg-green-500' : 'bg-gray-300'}`} />
            <div>
              <p className="text-sm text-gray-500">Status</p>
              <p className="font-medium">{isStarted ? "In Progress" : "Not Started"}</p>
            </div>
          </div>

          <div className={`bg-white border rounded-2xl p-4 flex items-center gap-3 ${isAccepted ? 'border-emerald-200' : 'border-gray-200'}`}>
            <div className={`w-3 h-3 rounded-full ${isAccepted ? 'bg-emerald-500' : 'bg-gray-300'}`} />
            <div>
              <p className="text-sm text-gray-500">Acceptance</p>
              <p className="font-medium">{isAccepted ? "Accepted" : "Pending"}</p>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-4 flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-amber-500" />
            <div>
              <p className="text-sm text-gray-500">Subtasks</p>
              <p className="font-medium">{`${uncompletedSubtasks.length} remaining`}</p>
            </div>
          </div>
        </div>

        {/* Sent back by the member */}
        {workStatus === "rework" && (
          <div className="bg-orange-50 border border-orange-200 text-orange-800 rounded-2xl p-5">
            <p className="font-semibold">
              {overview?.review?.label === "admin_rejected"
                ? "The Super Admin rejected your work. Please correct it and send it again."
                : "Your Tionix member rejected your work. Please correct it and send it again."}
            </p>
            {overview?.review_note && <p className="text-sm mt-1"><span>Reason:</span> {overview.review_note}</p>}
            {(overview?.subtasks || []).some(s => s.rework) && (
              <p className="text-sm mt-1">
                <span>Do these again:</span> {(overview?.subtasks || []).filter(s => s.rework).map(s => s.name).join(", ")}
              </p>
            )}
            <p className="text-sm mt-1">You can upload corrected documents below and press "I have completed" again.</p>
            {!isStarted && <p className="text-sm mt-1">Ask your member to start a new shift.</p>}
          </div>
        )}

        {/* Waiting for the member */}
        {waitingForReview && (
          <div className="bg-purple-50 border border-purple-200 text-purple-800 rounded-2xl p-5">
            <p className="font-semibold">
              {overview?.review?.label === "tionix_approved"
                ? "Approved by your Tionix member. Waiting for the Super Admin's final approval."
                : "Sent for review. Waiting for your Tionix member."}
            </p>
            <p className="text-sm mt-1">
              The task counts as completed only after your Tionix member and then the Super Admin approve it.
            </p>
            {(overview?.engineer_documents || []).length > 0 && (
              <div className="mt-2 flex items-center gap-2 text-sm">
                Your documents: <DocumentsButton docs={overview.engineer_documents} title="My documents" />
              </div>
            )}
            {overview?.review?.label === "submitted" && (<>
            <button
              onClick={handleCancelComplete}
              disabled={actionLoading}
              className="mt-3 px-4 py-2 bg-white border border-purple-300 text-purple-700 rounded-xl text-sm font-medium hover:bg-purple-100 disabled:opacity-50"
            >
              {actionLoading ? "Please wait..." : "↩ Cancel 'I have completed'"}
            </button>
            <p className="text-xs mt-2 text-purple-700">
              Pressed it by mistake? You can take it back until your member reviews it.
            </p>
            </>)}
          </div>
        )}

        {/* I have completed */}
        {allSubtasksCompleted && !activeSubtask && overview && !waitingForReview && workStatus !== "completed" && (
          <div className="bg-white rounded-2xl shadow-sm border border-emerald-200 p-6 space-y-3">
            <h2 className="text-xl font-semibold text-gray-900">All subtasks are done</h2>
            <p className="text-sm text-gray-500">Tell your member the work is finished. They will check it.</p>
            <textarea
              rows={2}
              value={doneNote}
              onChange={(e) => setDoneNote(e.target.value)}
              placeholder="Remarks for your member (optional)"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
            />
            <div className="border border-dashed border-gray-300 rounded-lg p-3">
              <label className="block text-sm font-medium text-gray-700">
                Supporting documents <span className="text-gray-400 font-normal">(optional · PDF, Word, Excel, CSV, JPG, PNG · 8 MB each)</span>
                <input type="file" multiple accept={DOC_ACCEPT} className="mt-2 block w-full text-sm"
                  onChange={(e) => setDocFiles(Array.from(e.target.files || []).slice(0, 10))} />
              </label>
              {docFiles.length > 0 && (
                <ul className="mt-2 text-xs text-gray-600 space-y-0.5">
                  {docFiles.map((f, i) => <li key={i}>📄 {f.name}</li>)}
                </ul>
              )}
              {(overview?.engineer_documents || []).length > 0 && (
                <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                  Already uploaded: <DocumentsButton docs={overview.engineer_documents} title="My documents" />
                </div>
              )}
            </div>
            <button
              onClick={handleComplete}
              disabled={actionLoading}
              className="px-8 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 text-white font-semibold rounded-xl text-sm transition"
            >
              {actionLoading ? "Sending..." : "✅ I have completed"}
            </button>
          </div>
        )}

        {/* Subtask Perform Area */}
        {isAccepted && !allSubtasksCompleted && !waitingForReview && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-xl font-semibold mb-5">Perform Subtask</h2>

            <div className="border border-gray-200 rounded-xl overflow-x-auto">
              <table className="w-full min-w-[40rem]">
                <thead>
                  <tr className="bg-gray-50 border-b">
                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-600">Subtask</th>
                    <th className="px-6 py-4 text-center text-sm font-medium text-gray-600 w-52">Action</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-600">Remarks / Link</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="hover:bg-gray-50">
                    <td className="px-6 py-5">
                      <select
                        value={selectedSubtask || (activeObj ? activeObj.id : "")}
                        onChange={(e) => setSelectedSubtask(e.target.value)}
                        disabled={!!activeSubtask}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                      >
                        <option value="">— Select Subtask —</option>
                        {(activeObj && !uncompletedSubtasks.includes(activeObj) ? [activeObj, ...uncompletedSubtasks] : uncompletedSubtasks).map((st) => (
                          <option key={st.id} value={st.id}>
                            {`${reworkIds.has(st.id) ? "🔁 " : ""}${st.subtask_name}${st.test_type ? ` (${st.test_type})` : ""}`}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-6 py-5 text-center">
                      {!activeSubtask ? (
                        <button
                          onClick={startSubtask}
                          disabled={!selectedSubtask || actionLoading}
                          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white py-3 rounded-xl font-medium text-sm transition"
                        >
                          {actionLoading ? "Starting..." : "Start"}
                        </button>
                      ) : (
                        <button
                          onClick={endSubtask}
                          disabled={!remarks.trim() || actionLoading}
                          className="w-full bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white py-3 rounded-xl font-medium text-sm transition"
                        >
                          {actionLoading ? "Ending..." : "End Subtask"}
                        </button>
                      )}
                    </td>

                    <td className="px-6 py-5">
                      <input
                        type="text"
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        placeholder="Enter remarks or Google Drive link"
                        disabled={!activeSubtask}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                      />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* End Project Button */}
        <div className="flex justify-end">
          <button
            onClick={handleEndProject}
            disabled={!isStarted || actionLoading}
            className="px-8 py-3 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white font-medium rounded-xl text-sm transition"
          >
            {actionLoading ? "Processing..." : "End Current Shift"}
          </button>
        </div>

        {/* Completion History */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-xl font-semibold mb-5">Completion History</h2>
          
          {completedLogs.filter(log => log.end_time).length === 0 ? (
            <p className="text-center py-12 text-gray-500">No subtasks completed yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem]">
                <thead>
                  <tr className="bg-gray-50 border-b">
                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-600">Subtask</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-600">Start Time</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-600">End Time</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-600">Duration</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-600">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {completedLogs.filter(log => log.end_time).map((log, i) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-6 py-4 font-medium">{log.subtask_name}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {new Date(log.start_time).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {new Date(log.end_time).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium">
                        {log.duration_hours ? formatHours(log.duration_hours) : "—"}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700 break-all">
                        {log.remarks || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PerformTask;