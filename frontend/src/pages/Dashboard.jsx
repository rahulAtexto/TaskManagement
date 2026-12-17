// import { useEffect, useState, useMemo, useCallback } from "react";
// import axios from "axios";
// import TopBar from "../components/TopBar";

// import {
//   LineChart,
//   Line,
//   XAxis,
//   YAxis,
//   CartesianGrid,
//   ResponsiveContainer,
//   Tooltip,
// } from "recharts";

// function Dashboard() {
//   const [projects, setProjects] = useState([]);
//   const [assignedTasks, setAssignedTasks] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [refreshing, setRefreshing] = useState(false);
//   const [user, setUser] = useState(null);
//   const [timePeriod, setTimePeriod] = useState("monthly");
//   const [activeTab, setActiveTab] = useState("assigned");




//   const API = "http://127.0.0.1:8000/api";

//   const fetchData = async () => {
//     const token = localStorage.getItem("token");
//     if (!token) {
//       setLoading(false);
//       return;
//     }

//     setRefreshing(true);
//     try {
//       const [projectsRes, assignedRes] = await Promise.all([
//         axios.get(`${API}/projects`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: [] })),
//         axios.get(`${API}/tasks`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: [] })),
//       ]);

//       setProjects(projectsRes.data || []);
//       setAssignedTasks(assignedRes.data || []);
//     } catch (err) {
//       console.error("Failed to refresh data:", err);
//     } finally {
//       setLoading(false);
//       setRefreshing(false);
//     }
//   };

//   useEffect(() => {
//     const token = localStorage.getItem("token");
//     if (!token) return;

//     axios.get(`${API}/me`, {
//       headers: { Authorization: `Bearer ${token}` }
//     })
//     .then(res => setUser(res.data))
//     .catch(err => console.error(err));
//   }, []);

//   useEffect(() => {
//     fetchData();
//   }, []);

//   // ==================== FIXED HOURS WORKED (Matches Report) ====================
//   const hoursWorkedData = useMemo(() => {
//     const days = [
//       { key: 1, label: "Mon" },
//       { key: 2, label: "Tue" },
//       { key: 3, label: "Wed" },
//       { key: 4, label: "Thu" },
//       { key: 5, label: "Fri" },
//       { key: 6, label: "Sat" },
//       { key: 0, label: "Sun" },
//     ];

//     return days.map((day) => {
//       let totalHours = 0;

//       assignedTasks
//         .filter((task) => {
//           const taskDate = new Date(task.assigned_date || task.created_at);
//           return !isNaN(taskDate.getTime()) && taskDate.getDay() === day.key;
//         })
//         .forEach((task) => {
//           // Priority 1: Use total_working_hours from report
//           if (task.total_working_hours != null) {
//             totalHours += Number(task.total_working_hours);
//           }
//           // Priority 2: Sum subtasks duration_hours
//           else if (task.subtasks && Array.isArray(task.subtasks)) {
//             const subHours = task.subtasks.reduce((sum, sub) => {
//               return sum + Number(sub.duration_hours || sub.hours || 0);
//             }, 0);
//             totalHours += subHours;
//           }
//           // Priority 3: Direct hours field
//           else {
//             totalHours += Number(task.hours || task.duration_hours || task.total_hours || 0);
//           }
//         });

//       return {
//         name: day.label,
//         hours: Number(totalHours.toFixed(1)),
//       };
//     });
//   }, [assignedTasks]);

//   const totalHoursThisWeek = hoursWorkedData.reduce((sum, item) => sum + item.hours, 0);

//   const isTaskCompleted = useCallback((task) => {
//     if (!task) return false;
//     if (task.end_time != null) return true;
//     if (task.completed_at != null) return true;
//     if (task.is_completed === true || task.completed === true || task.completed === 1) return true;
//     if (task.status && ["completed", "done", "finished", "closed"].includes(task.status.toLowerCase())) return true;

//     if (task.subtasks && Array.isArray(task.subtasks) && task.subtasks.length > 0) {
//       const totalSubtasks = task.subtasks.length;
//       const completedSubtasks = task.subtasks.filter(sub =>
//         sub.subtask_end_time != null ||
//         sub.end_time != null ||
//         sub.completed === true ||
//         sub.is_completed === true ||
//         (sub.status && sub.status.toLowerCase() === "completed")
//       ).length;
//       return completedSubtasks >= totalSubtasks;
//     }
//     if (task.subtask_end_time != null) return true;
//     return false;
//   }, []);

//   const { filteredProjects, filteredTasks } = useMemo(() => {
//     const now = new Date();
//     let startDate = new Date();

//     switch (timePeriod) {
//       case "weekly": startDate.setDate(now.getDate() - 7); break;
//       case "monthly": startDate.setMonth(now.getMonth() - 1); break;
//       case "yearly": startDate.setFullYear(now.getFullYear() - 1); break;
//       default: return { filteredProjects: projects, filteredTasks: assignedTasks };
//     }

//     const filteredP = projects.filter(p => {
//       const pDate = new Date(p.start_date || p.created_at || p.deadline || Date.now());
//       return pDate >= startDate;
//     });

//     const filteredT = assignedTasks.filter(t => {
//       const tDate = new Date(t.assigned_date || t.created_at || Date.now());
//       return tDate >= startDate;
//     });

//     return { filteredProjects: filteredP, filteredTasks: filteredT };
//   }, [projects, assignedTasks, timePeriod]);

//   const today = useMemo(() => {
//     const d = new Date();
//     d.setHours(0, 0, 0, 0);
//     return d;
//   }, []);

//   const overdueCount = useMemo(() => {
//     const assignedProjectIds = new Set(assignedTasks.map(t => String(t.project_id)));
//     return projects.filter(project => {
//       if (project.is_completed === true || project.status?.toLowerCase() === "completed") return false;
//       const deadline = project.deadline || project.due_date || project.end_date || project.project_date;
//       if (!deadline) return false;
//       const dueDate = new Date(deadline);
//       if (isNaN(dueDate.getTime())) return false;
//       dueDate.setHours(0, 0, 0, 0);
//       return dueDate < today && !assignedProjectIds.has(String(project.id || project.project_id));
//     }).length;
//   }, [projects, assignedTasks, today]);

//   const notStartedCount = filteredTasks.filter(task => {
//     if (task.status) {
//       const status = task.status.toLowerCase();
//       return ["pending", "not_started", "assigned", "todo"].includes(status);
//     }
//     if (task.completed || task.completed_at || task.started_at) return false;
//     return true;
//   }).length;

//   const totalProjects = filteredProjects.length;
//   const assignedCount = filteredTasks.length;
//   const unassignedProjects = filteredProjects.filter(p =>
//     !assignedTasks.some(a => String(a.project_id) === String(p.id || p.project_id))
//   ).length;

//   const completedProjects = useMemo(() => {
//     return filteredProjects.filter(project => {
//       if (project.is_completed === true || project.status?.toLowerCase() === "completed") return true;
//       const projectTasks = filteredTasks.filter(task =>
//         String(task.project_id) === String(project.id || project.project_id)
//       );
//       if (projectTasks.length === 0) return false;
//       return projectTasks.every(isTaskCompleted);
//     }).length;
//   }, [filteredProjects, filteredTasks, isTaskCompleted]);

//   const performanceData = useMemo(() => {
//     const days = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
//     const now = new Date();
//     const thisWeekData = Array(7).fill(0);
//     const lastWeekData = Array(7).fill(0);

//     const completedItems = [...projects, ...assignedTasks].filter(item => isTaskCompleted(item));

//     completedItems.forEach(item => {
//       const date = new Date(item.completed_at || item.end_time || item.updated_at || item.start_date || item.created_at);
//       if (isNaN(date.getTime())) return;
//       const dayIndex = date.getDay();
//       const diffTime = Math.ceil((now - date) / (1000 * 3600 * 24));
//       if (diffTime <= 7 && diffTime > 0) thisWeekData[dayIndex]++;
//       else if (diffTime <= 14 && diffTime > 7) lastWeekData[dayIndex]++;
//     });

//     return days.map((day, index) => ({
//       day,
//       "This Week": thisWeekData[index],
//       "Last Week": lastWeekData[index],
//     }));
//   }, [projects, assignedTasks, isTaskCompleted]);

//   return (
// <div className="min-h-screen relative z-10 px-8 py-6">
//      <div className="max-w-[1700px] mx-auto pt-4">
  
//     <TopBar />
  
// </div>

// <div className="max-w-[1700px] mx-auto pt-8 space-y-8">
//         {/* KPI Section */}
//         <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-5 shadow-sm">
//           <div className="flex justify-between items-center mb-5 flex-wrap gap-3">
//             <div>
//               <h2 className="text-base font-semibold text-gray-800">Overview</h2>
//               <p className="text-xs text-gray-500 mt-0.5">Project performance summary</p>
//             </div>

//             <div className="inline-flex bg-[#f3f6fb] rounded-xl border border-[#e5e7eb] p-1">
//               {["weekly", "monthly", "yearly", "all"].map((period) => (
//                 <button
//                   key={period}
//                   onClick={() => setTimePeriod(period)}
//                   className={`px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-all duration-200 ${
//                     timePeriod === period
//                       ? "bg-blue-600 text-white shadow-sm"
//                       : "text-gray-600 hover:bg-white"
//                   }`}
//                 >
//                   {period === "all" ? "All" : period.charAt(0).toUpperCase() + period.slice(1)}
//                 </button>
//               ))}
//             </div>
//           </div>

//           <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
//             <div className="bg-gradient-to-br from-blue-50 to-white border border-blue-100 rounded-xl p-4 hover:border-blue-200 transition-all duration-200">
//               <div className="flex items-start justify-between">
//                 <div>
//                   <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Total Projects</p>
//                   <h2 className="text-2xl sm:text-3xl font-semibold text-gray-900 mt-2">{totalProjects}</h2>
//                   <p className="text-[11px] text-gray-400 mt-1">
//                     {timePeriod === "all" ? "All time" : timePeriod.charAt(0).toUpperCase() + timePeriod.slice(1)}
//                   </p>
//                 </div>
//                 <div className="w-2 h-10 rounded-full bg-blue-500"></div>
//               </div>
//             </div>

//             <div className="bg-gradient-to-br from-indigo-50 to-white border border-indigo-100 rounded-xl p-4 hover:border-indigo-200 transition-all duration-200">
//               <div className="flex items-start justify-between">
//                 <div>
//                   <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Assigned</p>
//                   <h2 className="text-2xl sm:text-3xl font-semibold text-indigo-600 mt-2">{assignedCount}</h2>
//                   <p className="text-[11px] text-gray-400 mt-1">
//                     {timePeriod === "all" ? "All time" : timePeriod.charAt(0).toUpperCase() + timePeriod.slice(1)}
//                   </p>
//                 </div>
//                 <div className="w-2 h-10 rounded-full bg-indigo-500"></div>
//               </div>
//             </div>

//             <div className="bg-gradient-to-br from-amber-50 to-white border border-amber-100 rounded-xl p-4 hover:border-amber-200 transition-all duration-200">
//               <div className="flex items-start justify-between">
//                 <div>
//                   <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Unassigned</p>
//                   <h2 className="text-2xl sm:text-3xl font-semibold text-amber-600 mt-2">{unassignedProjects}</h2>
//                   <p className="text-[11px] text-gray-400 mt-1">
//                     {timePeriod === "all" ? "All time" : timePeriod.charAt(0).toUpperCase() + timePeriod.slice(1)}
//                   </p>
//                 </div>
//                 <div className="w-2 h-10 rounded-full bg-amber-500"></div>
//               </div>
//             </div>

//             <div className="bg-gradient-to-br from-emerald-50 to-white border border-emerald-100 rounded-xl p-4 hover:border-emerald-200 transition-all duration-200">
//               <div className="flex items-start justify-between">
//                 <div>
//                   <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Completed</p>
//                   <h2 className="text-2xl sm:text-3xl font-semibold text-emerald-600 mt-2">{completedProjects}</h2>
//                   <p className="text-[11px] text-gray-400 mt-1">
//                     {timePeriod === "all" ? "All time" : timePeriod.charAt(0).toUpperCase() + timePeriod.slice(1)}
//                   </p>
//                 </div>
//                 <div className="w-2 h-10 rounded-full bg-emerald-500"></div>
//               </div>
//             </div>
//           </div>
//         </div>

//         {/* Critical Alerts */}
//        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

//   {/* Critical Alerts Card - Very Compact */}
//   <div className="bg-white border border-red-200 rounded-2xl p-4">
//     <div className="flex items-center gap-3">
//       <span className="relative flex h-3 w-3">
//         <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
//         <span className="relative inline-flex rounded-full h-3 w-3 bg-red-600"></span>
//       </span>
//       <p className="text-sm font-semibold text-red-700">Critical Alerts</p>
//     </div>

//     <div className="flex gap-3 mt-3">
//       <div className="flex-1 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5 text-center">
//         <p className="text-[10px] text-gray-500">Not Started</p>
//         <p className={`text-xl font-bold text-red-600 ${notStartedCount > 0 ? "animate-pulse" : ""}`}>
//           {notStartedCount}
//         </p>
//       </div>
//       <div className="flex-1 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5 text-center">
//         <p className="text-[10px] text-gray-500">Overdue</p>
//         <p className={`text-xl font-bold text-red-700 ${overdueCount > 0 ? "animate-pulse" : ""}`}>
//           {overdueCount}
//         </p>
//       </div>
//     </div>
//   </div>

//   {/* Quick Actions Card - Very Compact */}
//   <div className="bg-white border border-gray-200 rounded-2xl p-4">
//     <h2 className="text-xs font-semibold text-gray-600 mb-3">Quick Actions</h2>
    
//     <div className="flex flex-col gap-2.5">
//       <a
//         href="/task-assign"
//         className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-5 rounded-xl transition-all text-sm text-center shadow-sm"
//       >
//         Assign New Task
//       </a>
//       <a
//         href="/manage-task"
//         className="border border-gray-300 hover:border-gray-400 hover:bg-gray-50 font-medium py-3 px-5 rounded-xl transition-all text-sm text-center"
//       >
//         Manage Tasks
//       </a>
//     </div>
//   </div>

// </div>

//         {/* Charts */}
//         <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-4">
//           {/* Task Performance */}
//           <div className="bg-white rounded-2xl border border-gray-200 p-4">
//             <div className="flex items-start justify-between mb-4">
//               <div>
//                 <h2 className="text-[15px] font-semibold text-gray-800">Task Performance</h2>
//                 <div className="flex items-center gap-4 mt-1">
//                   <div className="flex items-center gap-1.5">
//                     <div className="w-2 h-2 rounded-full bg-blue-600"></div>
//                     <span className="text-[11px] text-gray-500">Assigned Tasks</span>
//                   </div>
//                   <div className="flex items-center gap-1.5">
//                     <div className="w-2 h-2 rounded-full bg-green-400"></div>
//                     <span className="text-[11px] text-gray-500">Completed Tasks</span>
//                   </div>
//                 </div>
//               </div>
//             </div>

//             <ResponsiveContainer width="100%" height={240}>
//               <LineChart data={performanceData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
//                 <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#edf2f7" />
//                 <XAxis dataKey="day" tick={{ fill: "#9ca3af", fontSize: 11 }} tickLine={false} axisLine={false} />
//                 <YAxis tick={{ fill: "#9ca3af", fontSize: 11 }} tickLine={false} axisLine={false} />
//                 <Tooltip contentStyle={{ borderRadius: "14px", border: "1px solid #e5e7eb" }} />
//                 <Line type="monotone" dataKey="This Week" stroke="#2563eb" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
//                 <Line type="monotone" dataKey="Last Week" stroke="#4ade80" strokeWidth={2.5} dot={false} strokeDasharray="5 5" />
//               </LineChart>
//             </ResponsiveContainer>
//           </div>

//           {/* Hours Worked - FIXED */}
//           <div className="bg-white rounded-2xl border border-gray-200 p-4">
//             <div className="flex items-start justify-between mb-4">
//               <div>
//                 <h2 className="text-[15px] font-semibold text-gray-800">Hours Worked</h2>
//                 <p className="text-[11px] text-gray-500 mt-1">Total engineer work hours</p>
//               </div>
//             </div>

//             <div className="mb-3">
//               <h1 className="text-[32px] leading-none font-semibold text-gray-900">
//                 {totalHoursThisWeek.toFixed(1)}h
//               </h1>
//               <p className="text-[11px] text-emerald-500 mt-2 font-medium">This week • Matches Report</p>
//             </div>

//             <ResponsiveContainer width="100%" height={180}>
//               <LineChart data={hoursWorkedData}>
//                 <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#edf2f7" />
//                 <XAxis dataKey="name" tick={{ fill: "#9ca3af", fontSize: 10 }} tickLine={false} axisLine={false} />
//                 <YAxis tick={{ fill: "#9ca3af", fontSize: 10 }} tickLine={false} axisLine={false} />
//                 <Tooltip formatter={(value) => [`${value} hrs`, "Hours Worked"]} />
//                 <Line type="monotone" dataKey="hours" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 3, fill: "#2563eb" }} activeDot={{ r: 5 }} />
//               </LineChart>
//             </ResponsiveContainer>
//           </div>
//         </div>

       
//           {/* Recent Tasks Section - FIXED DATE */}
// {/* Recent Tasks Section - FIXED */}
// {/* Recent Tasks Section - FIXED UNASSIGNED */}
// <div className="bg-white rounded-2xl border border-gray-200 p-6 lg:col-span-2">
//   <div className="flex justify-between items-center mb-5">
//     <h2 className="text-lg font-semibold text-gray-800">Recent Tasks</h2>
    
//     <div className="flex items-center gap-4">
//       <button 
//         onClick={fetchData} 
//         disabled={refreshing}
//         className="text-sm text-gray-500 hover:text-gray-700 transition disabled:opacity-50"
//       >
//         {refreshing ? "Refreshing..." : "Refresh"}
//       </button>
//       <a href="/task-assign-list" className="text-blue-600 hover:text-blue-700 text-sm font-medium">
//         View All →
//       </a>
//     </div>
//   </div>

//   {/* Tabs */}
//   <div className="flex border-b border-gray-200 mb-4">
//     <button
//       onClick={() => setActiveTab("assigned")}
//       className={`px-5 py-2 font-medium text-sm transition-all ${
//         activeTab === "assigned" ? "border-b-2 border-blue-600 text-blue-600" : "text-gray-500 hover:text-gray-700"
//       }`}
//     >
//       Recently Assigned
//     </button>
//     <button
//       onClick={() => setActiveTab("unassigned")}
//       className={`px-5 py-2 font-medium text-sm transition-all ${
//         activeTab === "unassigned" ? "border-b-2 border-blue-600 text-blue-600" : "text-gray-500 hover:text-gray-700"
//       }`}
//     >
//       Unassigned Tasks
//     </button>
//   </div>

//   {loading ? (
//     <p className="text-gray-500 py-12 text-center">Loading tasks...</p>
//   ) : (
//     <div className="overflow-x-auto">
//       <table className="w-full min-w-full text-sm">
//         <thead>
//           <tr className="border-b border-gray-200 text-left">
//             <th className="py-3 px-4 font-medium text-gray-500">Project ID</th>
//             <th className="py-3 px-4 font-medium text-gray-500">Engineer / Client</th>
//             <th className="py-3 px-4 font-medium text-gray-500">Rate / Type</th>
//             <th className="py-3 px-4 font-medium text-gray-500">Date</th>
//             <th className="py-3 px-4 font-medium text-gray-500 text-center">Status</th>
//           </tr>
//         </thead>
//         <tbody className="divide-y divide-gray-100">
//           {activeTab === "assigned" ? (
//             // ASSIGNED TASKS
//             !Array.isArray(assignedTasks) || assignedTasks.length === 0 ? (
//               <tr><td colSpan="5" className="py-12 text-center text-gray-500">No assigned tasks yet</td></tr>
//             ) : (
//               assignedTasks.slice(0, 6).map((task) => {
//                 const dateField = task.assigned_at || task.assigned_date || task.created_at || task.updated_at;
//                 return (
//                   <tr key={task.id || task.project_id} className="hover:bg-gray-50 transition">
//                     <td className="py-4 px-4 font-medium">#{task.project_id}</td>
//                     <td className="py-4 px-4">{task.engineer_name || "—"}</td>
//                     <td className="py-4 px-4 font-semibold text-blue-600">₹{task.test_rate || task.rate || 0}</td>
//                     <td className="py-4 px-4 text-sm text-gray-500">
//                       {dateField ? new Date(dateField).toLocaleDateString('en-IN') : "—"}
//                     </td>
//                     <td className="py-4 px-4 text-center">
//                       <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-medium">ASSIGNED</span>
//                     </td>
//                   </tr>
//                 );
//               })
//             )
//           ) : (
//             // UNASSIGNED TASKS - IMPROVED MATCHING
//             (() => {
//               const assignedProjectIds = new Set(
//                 assignedTasks.map(a => String(a.project_id || a.id).trim())
//               );

//               const unassignedList = projects.filter(project => {
//                 const projectId = String(project.project_id || project.id).trim();
//                 return !assignedProjectIds.has(projectId);
//               });

//               if (unassignedList.length === 0) {
//                 return (
//                   <tr>
//                     <td colSpan="5" className="py-12 text-center text-gray-500">
//                       No unassigned projects found
//                     </td>
//                   </tr>
//                 );
//               }

//               return unassignedList.slice(0, 6).map((project) => {
//                 const dateField = project.deadline || project.project_date || project.created_at || project.start_date;
//                 return (
//                   <tr key={project.id || project.project_id} className="hover:bg-gray-50 transition">
//                     <td className="py-4 px-4 font-medium">#{project.project_id || project.id}</td>
//                     <td className="py-4 px-4 text-gray-700">
//                       {project.client_id || project.contact_person || project.client_name || "—"}
//                     </td>
//                     <td className="py-4 px-4">{project.project_type || "—"}</td>
//                     <td className="py-4 px-4 text-sm text-gray-500">
//                       {dateField ? new Date(dateField).toLocaleDateString('en-IN') : "—"}
//                     </td>
//                     <td className="py-4 px-4 text-center">
//                       <span className="bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-xs font-medium">UNASSIGNED</span>
//                     </td>
//                   </tr>
//                 );
//               });
//             })()
//           )}
//         </tbody>
//       </table>
//     </div>
//   )}
// </div>

//   </div>
//   </div>
//   );
// }

// export default Dashboard;
import { useEffect, useState, useMemo, useCallback } from "react";
import axios from "axios";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import TopBar from "../components/TopBar";
import { Link } from "react-router-dom";
import { formatHours } from "../utils/duration";
function Dashboard() {
  const [projects, setProjects] = useState([]);
  const [assignedTasks, setAssignedTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [user, setUser] = useState(null);
  const [timePeriod, setTimePeriod] = useState("monthly");
  const [activeTab, setActiveTab] = useState("assigned");

  const API = "/api";

  const fetchData = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setLoading(false);
      return;
    }

    setRefreshing(true);
    try {
      const [projectsRes, assignedRes] = await Promise.all([
        axios.get(`${API}/projects`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: [] })),
        axios.get(`${API}/tasks`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: [] })),
      ]);

      setProjects(projectsRes.data || []);
      setAssignedTasks(assignedRes.data || []);
    } catch (err) {
      console.error("Failed to refresh data:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    axios.get(`${API}/me`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => setUser(res.data))
    .catch(err => console.error(err));
  }, []);

  useEffect(() => {
    fetchData();
  }, []);

  // ==================== HOURS WORKED DATA ====================
  const hoursWorkedData = useMemo(() => {
    const days = [
      { key: 1, label: "Mon" },
      { key: 2, label: "Tue" },
      { key: 3, label: "Wed" },
      { key: 4, label: "Thu" },
      { key: 5, label: "Fri" },
      { key: 6, label: "Sat" },
      { key: 0, label: "Sun" },
    ];

    return days.map((day) => {
      let totalHours = 0;

      assignedTasks
        .filter((task) => {
          const taskDate = new Date(task.assigned_date || task.created_at);
          return !isNaN(taskDate.getTime()) && taskDate.getDay() === day.key;
        })
        .forEach((task) => {
          if (task.total_working_hours != null) {
            totalHours += Number(task.total_working_hours);
          } else if (task.subtasks && Array.isArray(task.subtasks)) {
            const subHours = task.subtasks.reduce((sum, sub) => {
              return sum + Number(sub.duration_hours || sub.hours || 0);
            }, 0);
            totalHours += subHours;
          } else {
            totalHours += Number(task.hours || task.duration_hours || task.total_hours || 0);
          }
        });

      return {
        name: day.label,
        hours: Number(totalHours.toFixed(2)),
      };
    });
  }, [assignedTasks]);

  const totalHoursThisWeek = hoursWorkedData.reduce((sum, item) => sum + item.hours, 0);

  const isTaskCompleted = useCallback((task) => {
    if (!task) return false;
    if (task.end_time != null || task.completed_at != null) return true;
    if (task.is_completed === true || task.completed === true || task.completed === 1) return true;
    if (task.status && ["completed", "done", "finished", "closed"].includes(task.status.toLowerCase())) return true;

    if (task.subtasks && Array.isArray(task.subtasks) && task.subtasks.length > 0) {
      const total = task.subtasks.length;
      const completed = task.subtasks.filter(sub =>
        sub.subtask_end_time != null || sub.end_time != null ||
        sub.completed === true || sub.is_completed === true ||
        (sub.status && sub.status.toLowerCase() === "completed")
      ).length;
      return completed >= total;
    }
    return false;
  }, []);

  const { filteredProjects, filteredTasks } = useMemo(() => {
    const now = new Date();
    let startDate = new Date();

    switch (timePeriod) {
      case "weekly": startDate.setDate(now.getDate() - 7); break;
      case "monthly": startDate.setMonth(now.getMonth() - 1); break;
      case "yearly": startDate.setFullYear(now.getFullYear() - 1); break;
      default: return { filteredProjects: projects, filteredTasks: assignedTasks };
    }

    const filteredP = projects.filter(p => {
      const pDate = new Date(p.start_date || p.created_at || p.deadline || Date.now());
      return pDate >= startDate;
    });

    const filteredT = assignedTasks.filter(t => {
      const tDate = new Date(t.assigned_date || t.created_at || Date.now());
      return tDate >= startDate;
    });

    return { filteredProjects: filteredP, filteredTasks: filteredT };
  }, [projects, assignedTasks, timePeriod]);

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const overdueCount = useMemo(() => {
    const assignedProjectIds = new Set(assignedTasks.map(t => String(t.project_id)));
    return projects.filter(project => {
      if (project.is_completed === true || project.status?.toLowerCase() === "completed") return false;
      const deadline = project.deadline || project.due_date || project.end_date || project.project_date;
      if (!deadline) return false;
      const dueDate = new Date(deadline);
      if (isNaN(dueDate.getTime())) return false;
      dueDate.setHours(0, 0, 0, 0);
      return dueDate < today && !assignedProjectIds.has(String(project.project_id));
    }).length;
  }, [projects, assignedTasks, today]);

  const notStartedCount = filteredTasks.filter(task => {
    // the server says it directly: not_started | in_progress | submitted | rework | completed
    if (task.work_status) return task.work_status === "not_started";
    if (task.status) {
      const status = task.status.toLowerCase();
      return ["pending", "not_started", "assigned", "todo"].includes(status);
    }
    if (task.completed || task.completed_at || task.started_at) return false;
    return true;
  }).length;

  const totalProjects = filteredProjects.length;
  const assignedCount = filteredTasks.length;
  // pressed "I have completed", waiting for a member / the admin to accept
  const waitingReviewCount = assignedTasks.filter(t => t.work_status === "submitted").length;
  // tasks point at a project by its project ID (e.g. "P-123"), not its row number
  const unassignedProjects = filteredProjects.filter(p =>
    !assignedTasks.some(a => String(a.project_id) === String(p.project_id))
  ).length;

  const completedProjects = useMemo(() => {
    return filteredProjects.filter(project => {
      if (project.is_completed === true || project.status?.toLowerCase() === "completed") return true;
      const projectTasks = filteredTasks.filter(task =>
        String(task.project_id) === String(project.project_id)
      );
      if (projectTasks.length === 0) return false;
      return projectTasks.every(isTaskCompleted);
    }).length;
  }, [filteredProjects, filteredTasks, isTaskCompleted]);

  const performanceData = useMemo(() => {
    const days = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
    const now = new Date();
    const thisWeekData = Array(7).fill(0);
    const lastWeekData = Array(7).fill(0);

    const completedItems = [...projects, ...assignedTasks].filter(item => isTaskCompleted(item));

    completedItems.forEach(item => {
      const date = new Date(item.completed_at || item.end_time || item.updated_at || item.start_date || item.created_at);
      if (isNaN(date.getTime())) return;
      const dayIndex = date.getDay();
      const diffTime = Math.ceil((now - date) / (1000 * 3600 * 24));
      if (diffTime <= 7 && diffTime > 0) thisWeekData[dayIndex]++;
      else if (diffTime <= 14 && diffTime > 7) lastWeekData[dayIndex]++;
    });

    return days.map((day, index) => ({
      day,
      "This Week": thisWeekData[index],
      "Last Week": lastWeekData[index],
    }));
  }, [projects, assignedTasks, isTaskCompleted]);

  return (
    <div className="min-h-screen p-6 relative z-10">
      <div className="max-w-7xl mx-auto space-y-8">
<div className="max-w-7xl mx-auto space-y-8">
  <TopBar />
</div>
        {/* KPI Section */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex justify-between items-center mb-6 flex-wrap gap-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-800">Overview</h2>
              <p className="text-sm text-gray-500 mt-1">Project performance summary</p>
            </div>

            <div className="inline-flex bg-[#f3f6fb] rounded-xl border border-[#e5e7eb] p-1">
              {["weekly", "monthly", "yearly", "all"].map((period) => (
                <button
                  key={period}
                  onClick={() => setTimePeriod(period)}
                  className={`px-5 py-2 text-sm font-medium rounded-lg transition-all ${
                    timePeriod === period
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-gray-600 hover:bg-white"
                  }`}
                >
                  {period === "all" ? "All" : period.charAt(0).toUpperCase() + period.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-6">
            <div className="bg-gradient-to-br from-blue-50 to-white border border-blue-100 rounded-2xl p-6 hover:border-blue-200 transition-all">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Total Projects</p>
                  <h2 className="text-4xl font-semibold text-gray-900 mt-3">{totalProjects}</h2>
                </div>
                <div className="w-3 h-12 rounded-full bg-blue-500"></div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-indigo-50 to-white border border-indigo-100 rounded-2xl p-6 hover:border-indigo-200 transition-all">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Assigned</p>
                  <h2 className="text-4xl font-semibold text-indigo-600 mt-3">{assignedCount}</h2>
                </div>
                <div className="w-3 h-12 rounded-full bg-indigo-500"></div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-amber-50 to-white border border-amber-100 rounded-2xl p-6 hover:border-amber-200 transition-all">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Unassigned</p>
                  <h2 className="text-4xl font-semibold text-amber-600 mt-3">{unassignedProjects}</h2>
                </div>
                <div className="w-3 h-12 rounded-full bg-amber-500"></div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-emerald-50 to-white border border-emerald-100 rounded-2xl p-6 hover:border-emerald-200 transition-all">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Completed</p>
                  <h2 className="text-4xl font-semibold text-emerald-600 mt-3">{completedProjects}</h2>
                </div>
                <div className="w-3 h-12 rounded-full bg-emerald-500"></div>
              </div>
            </div>

            {/* Engineer says it is done; a member or the admin must accept or send it back */}
            <Link
              to="/task-board?filter=review"
              className="block bg-gradient-to-br from-purple-50 to-white border border-purple-100 rounded-2xl p-6 hover:border-purple-300 transition-all"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Waiting for review</p>
                  <h2 className="text-4xl font-semibold text-purple-600 mt-3">{waitingReviewCount}</h2>
                  <p className="text-xs text-purple-700 mt-2">Engineer finished, not yet accepted</p>
                </div>
                <div className="w-3 h-12 rounded-full bg-purple-500"></div>
              </div>
            </Link>
          </div>
        </div>

        {/* Critical Alerts & Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-red-200 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-600"></span>
              </span>
              <p className="text-lg font-semibold text-red-700">Critical Alerts</p>
            </div>

            <div className="flex gap-4">
              <div className="flex-1 bg-red-50 border border-red-200 rounded-xl px-5 py-5 text-center">
                <p className="text-sm text-gray-500">Not Started</p>
                <p className={`text-4xl font-bold text-red-600 mt-2 ${notStartedCount > 0 ? "animate-pulse" : ""}`}>
                  {notStartedCount}
                </p>
              </div>
              <div className="flex-1 bg-red-50 border border-red-200 rounded-xl px-5 py-5 text-center">
                <p className="text-sm text-gray-500">Overdue</p>
                <p className={`text-4xl font-bold text-red-700 mt-2 ${overdueCount > 0 ? "animate-pulse" : ""}`}>
                  {overdueCount}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-6">
            <h2 className="text-lg font-semibold text-gray-700 mb-4">Quick Actions</h2>
            <div className="flex flex-col gap-3">
              <a
                href="/task-assign"
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-4 px-6 rounded-xl transition-all text-center text-lg"
              >
                Assign New Task
              </a>
              <a
                href="/manage-task"
                className="border border-gray-300 hover:border-gray-400 hover:bg-gray-50 font-medium py-4 px-6 rounded-xl transition-all text-center text-lg"
              >
                Manage Tasks
              </a>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-6">
          {/* Task Performance */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <div className="flex items-start justify-between mb-5">
              <div>
                <h2 className="text-lg font-semibold text-gray-800">Task Performance</h2>
                <div className="flex items-center gap-4 mt-2">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-blue-600"></div>
                    <span className="text-sm text-gray-500">Assigned Tasks</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-green-400"></div>
                    <span className="text-sm text-gray-500">Completed Tasks</span>
                  </div>
                </div>
              </div>
            </div>

            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={performanceData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#edf2f7" />
                <XAxis dataKey="day" tick={{ fill: "#9ca3af", fontSize: 12 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: "#9ca3af", fontSize: 12 }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid #e5e7eb" }} />
                <Line type="monotone" dataKey="This Week" stroke="#2563eb" strokeWidth={3} dot={false} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="Last Week" stroke="#4ade80" strokeWidth={3} dot={false} strokeDasharray="6 4" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Hours Worked */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <div className="flex items-start justify-between mb-5">
              <div>
                <h2 className="text-lg font-semibold text-gray-800">Hours Worked</h2>
                <p className="text-sm text-gray-500 mt-1">Total engineer work hours this week</p>
              </div>
            </div>

            <div className="mb-4">
              <h1 className="text-5xl font-semibold text-gray-900">
                {formatHours(totalHoursThisWeek, "0 min")}
              </h1>
              <p className="text-emerald-600 font-medium">This Week</p>
            </div>

            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={hoursWorkedData}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#edf2f7" />
                <XAxis dataKey="name" tick={{ fill: "#9ca3af", fontSize: 12 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: "#9ca3af", fontSize: 12 }} tickLine={false} axisLine={false} />
                <Tooltip formatter={(value) => [formatHours(value, "0 min"), "Time worked"]} />
                <Line type="monotone" dataKey="hours" stroke="#2563eb" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Tasks */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold text-gray-800">Recent Tasks</h2>
            <div className="flex items-center gap-4">
              <button 
                onClick={fetchData} 
                disabled={refreshing}
                className="text-sm text-gray-500 hover:text-gray-700 transition disabled:opacity-50"
              >
                {refreshing ? "Refreshing..." : "Refresh"}
              </button>
              <a href="/task-assign-list" className="text-blue-600 hover:text-blue-700 font-medium">
                View All →
              </a>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-gray-200 mb-5">
            <button
              onClick={() => setActiveTab("assigned")}
              className={`px-6 py-3 font-medium transition-all ${
                activeTab === "assigned" ? "border-b-2 border-blue-600 text-blue-600" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Recently Assigned
            </button>
            <button
              onClick={() => setActiveTab("unassigned")}
              className={`px-6 py-3 font-medium transition-all ${
                activeTab === "unassigned" ? "border-b-2 border-blue-600 text-blue-600" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Unassigned Tasks
            </button>
          </div>

          {loading ? (
            <p className="text-gray-500 py-20 text-center">Loading tasks...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-left">
                    <th className="py-4 px-4 font-medium text-gray-500">Project Title</th>
                    <th className="py-4 px-4 font-medium text-gray-500">Engineer / Client</th>
                    <th className="py-4 px-4 font-medium text-gray-500">Rate / Type</th>
                    <th className="py-4 px-4 font-medium text-gray-500">Date</th>
                    <th className="py-4 px-4 font-medium text-gray-500 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {/* Your table body remains the same - I kept it unchanged */}
                  {activeTab === "assigned" ? (
                    !Array.isArray(assignedTasks) || assignedTasks.length === 0 ? (
                      <tr><td colSpan="5" className="py-12 text-center text-gray-500">No assigned tasks yet</td></tr>
                    ) : (
                      assignedTasks.slice(0, 6).map((task) => {
                        const dateField = task.assigned_at || task.assigned_date || task.created_at || task.updated_at;
                        return (
                          <tr key={task.id || task.project_id} className="hover:bg-gray-50 transition">
                            <td className="py-4 px-4 font-medium">{task.project_id}</td>
                            <td className="py-4 px-4">{task.engineer_name || "—"}</td>
                            <td className="py-4 px-4 font-semibold text-blue-600">₹{task.test_rate || task.rate || 0}</td>
                            <td className="py-4 px-4 text-sm text-gray-500">
                              {dateField ? new Date(dateField).toLocaleDateString('en-IN') : "—"}
                            </td>
                            <td className="py-4 px-4 text-center">
                              <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-medium">ASSIGNED</span>
                            </td>
                          </tr>
                        );
                      })
                    )
                  ) : (
                    // Unassigned logic (kept as you had)
                    (() => {
                      const assignedProjectIds = new Set(assignedTasks.map(a => String(a.project_id || a.id).trim()));
                      const unassignedList = projects.filter(project => {
                        const projectId = String(project.project_id || project.id).trim();
                        return !assignedProjectIds.has(projectId);
                      });

                      if (unassignedList.length === 0) {
                        return <tr><td colSpan="5" className="py-12 text-center text-gray-500">No unassigned projects found</td></tr>;
                      }

                      return unassignedList.slice(0, 6).map((project) => {
                        const dateField = project.deadline || project.project_date || project.created_at || project.start_date;
                        return (
                          <tr key={project.id || project.project_id} className="hover:bg-gray-50 transition">
                            <td className="py-4 px-4 font-medium">#{project.project_id || project.id}</td>
                            <td className="py-4 px-4 text-gray-700">
                              {project.client_id || project.contact_person || project.client_name || "—"}
                            </td>
                            <td className="py-4 px-4">{project.project_type || "—"}</td>
                            <td className="py-4 px-4 text-sm text-gray-500">
                              {dateField ? new Date(dateField).toLocaleDateString('en-IN') : "—"}
                            </td>
                            <td className="py-4 px-4 text-center">
                              <span className="bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-xs font-medium">UNASSIGNED</span>
                            </td>
                          </tr>
                        );
                      });
                    })()
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

export default Dashboard;