// // import { useState, useEffect } from "react";
// // import axios from "axios";
// // import { usePopup } from "../utils/PopupContext";

// // function TaskAssignList() {
// //   const [activeTab, setActiveTab] = useState("unassigned");
// //   const [unassignedProjects, setUnassignedProjects] = useState([]);
// //   const [assignedTasks, setAssignedTasks] = useState([]);
// //   const [loading, setLoading] = useState(true);
// //   const { showPopup } = usePopup();

// //   const token = localStorage.getItem("token");
// //   const authHeader = { headers: { Authorization: `Bearer ${token}` } };
// //   const BASE_URL = "/api";

// //   useEffect(() => {
// //     const loadData = async () => {
// //       if (!token) {
// //         showPopup("Please login first", { type: "error" });
// //         return;
// //       }

// //       setLoading(true);
// //       try {
// //         const [unassignedRes, assignedRes] = await Promise.all([
// //           axios.get(`${BASE_URL}/unassigned`, authHeader),
// //           axios.get(`${BASE_URL}/task-assignments`, authHeader),
// //         ]);

// //         setUnassignedProjects(unassignedRes.data || []);
// //         setAssignedTasks(assignedRes.data || []);
// //       } catch (err) {
// //         console.error(err);
// //         showPopup("Failed to load tasks", { type: "error" });
// //       } finally {
// //         setLoading(false);
// //       }
// //     };

// //     loadData();
// //   }, [token]);

// //   return (
// //     <div className="bg-gray-200 min-h-screen p-6">
// //       <div className="max-w-7xl mx-auto space-y-6">
// //         <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-6 shadow">
// //           <h2 className="text-2xl font-semibold">Task Assignment List</h2>
// //           <p className="text-sm opacity-90 mt-1">View unassigned projects and all assigned tasks</p>
// //         </div>

// //         {/* Toggle Switch */}
// //         <div className="flex justify-center">
// //           <div className="inline-flex bg-white rounded-2xl shadow p-1 border border-gray-200">
// //             <button
// //               onClick={() => setActiveTab("unassigned")}
// //               className={`px-8 py-3 rounded-xl font-medium transition-all ${
// //                 activeTab === "unassigned" ? "bg-blue-600 text-white shadow" : "text-gray-600 hover:bg-gray-100"
// //               }`}
// //             >
// //               Unassigned Projects
// //             </button>
// //             <button
// //               onClick={() => setActiveTab("assigned")}
// //               className={`px-8 py-3 rounded-xl font-medium transition-all ${
// //                 activeTab === "assigned" ? "bg-blue-600 text-white shadow" : "text-gray-600 hover:bg-gray-100"
// //               }`}
// //             >
// //               Assigned Tasks
// //             </button>
// //           </div>
// //         </div>

// //         {loading && (
// //           <div className="bg-white rounded-2xl p-12 text-center text-gray-500">
// //             Loading tasks...
// //           </div>
// //         )}

// //         {/* ====================== UNASSIGNED PROJECTS - FULL DETAILS ====================== */}
// //         {!loading && activeTab === "unassigned" && (
// //           <div className="bg-white rounded-2xl shadow overflow-hidden">
// //             <div className="overflow-x-auto">
// //               <table className="w-full text-sm">
// //                 <thead className="bg-blue-50 sticky top-0">
// //                   <tr>
// //                     <th className="px-4 py-3 text-left">#</th>
// //                     <th className="px-4 py-3 text-left">Project ID</th>
// //                     <th className="px-4 py-3 text-left">Service</th>
// //                     <th className="px-4 py-3 text-left">Project Type</th>
// //                     <th className="px-4 py-3 text-left">Country</th>
// //                     <th className="px-4 py-3 text-left">State</th>
// //                     <th className="px-4 py-3 text-left">City</th>
// //                     <th className="px-4 py-3 text-left">No. of Days</th>
// //                     <th className="px-4 py-3 text-left">Deadline</th>
// //                     <th className="px-4 py-3 text-left">Client ID</th>
// //                     <th className="px-4 py-3 text-left">Pickup Type</th>
// //                     <th className="px-4 py-3 text-left">Contact Person</th>
// //                     <th className="px-4 py-3 text-left">Phone</th>
// //                     <th className="px-4 py-3 text-left">Address</th>
// //                     <th className="px-4 py-3 text-left">Project Date</th>
// //                     <th className="px-4 py-3 text-left">Start Date</th>
// //                     <th className="px-4 py-3 text-center">Status</th>
// //                   </tr>
// //                 </thead>
// //                 <tbody>
// //                   {unassignedProjects.length === 0 ? (
// //                     <tr>
// //                       <td colSpan="17" className="text-center py-12 text-gray-500">
// //                         No unassigned projects available
// //                       </td>
// //                     </tr>
// //                   ) : (
// //                     unassignedProjects.map((p, index) => (
// //                       <tr key={p.id} className="border-t hover:bg-blue-50/50">
// //                         <td className="px-4 py-3">{index + 1}</td>
// //                         <td className="px-4 py-3 font-medium">#{p.project_id}</td>
// //                         <td className="px-4 py-3">{p.service || "-"}</td>
// //                         <td className="px-4 py-3">{p.project_type}</td>
// //                         <td className="px-4 py-3">{p.country || "-"}</td>
// //                         <td className="px-4 py-3">{p.state || "-"}</td>
// //                         <td className="px-4 py-3">{p.city || "-"}</td>
// //                         <td className="px-4 py-3">{p.no_of_days || "-"}</td>
// //                         <td className="px-4 py-3 text-red-600">
// //                           {p.deadline ? new Date(p.deadline).toLocaleDateString() : "-"}
// //                         </td>
// //                         <td className="px-4 py-3">{p.client_id || "-"}</td>
// //                         <td className="px-4 py-3">{p.pickup_type || "-"}</td>
// //                         <td className="px-4 py-3">{p.contact_person || "-"}</td>
// //                         <td className="px-4 py-3">{p.phone || "-"}</td>
// //                         <td className="px-4 py-3 text-xs">{p.address || "-"}</td>
// //                         <td className="px-4 py-3">{p.project_date ? new Date(p.project_date).toLocaleDateString() : "-"}</td>
// //                         <td className="px-4 py-3">{p.start_date ? new Date(p.start_date).toLocaleDateString() : "-"}</td>
// //                         <td className="px-4 py-3 text-center">
// //                           <span className="bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-xs font-medium">
// //                             UNASSIGNED
// //                           </span>
// //                         </td>
// //                       </tr>
// //                     ))
// //                   )}
// //                 </tbody>
// //               </table>
// //             </div>
// //           </div>
// //         )}

// //         {/* ====================== ASSIGNED TASKS - FULL DETAILS ====================== */}
// //         {!loading && activeTab === "assigned" && (
// //           <div className="bg-white rounded-2xl shadow overflow-hidden">
// //             <div className="overflow-x-auto">
// //               <table className="w-full text-sm">
// //                 <thead className="bg-blue-50 sticky top-0">
// //                   <tr>
// //                     <th className="px-4 py-3 text-left">#</th>
// //                     <th className="px-4 py-3 text-left">Project ID</th>
// //                     <th className="px-4 py-3 text-left">Engineer Name</th>
// //                     <th className="px-4 py-3 text-left">Test Rate</th>
// //                     <th className="px-4 py-3 text-left">Return Mode</th>
// //                     <th className="px-4 py-3 text-left">Return Address</th>
// //                     <th className="px-4 py-3 text-left">Return Contact</th>
// //                     <th className="px-4 py-3 text-left">Return Mobile</th>
// //                     <th className="px-4 py-3 text-left">Return Email</th>
// //                     <th className="px-4 py-3 text-left">Assigned At</th>
// //                     <th className="px-4 py-3 text-center">Status</th>
// //                   </tr>
// //                 </thead>
// //                 <tbody>
// //                   {assignedTasks.length === 0 ? (
// //                     <tr>
// //                       <td colSpan="11" className="text-center py-12 text-gray-500">
// //                         No assigned tasks yet
// //                       </td>
// //                     </tr>
// //                   ) : (
// //                     assignedTasks.map((task, index) => (
// //                       <tr key={task.id} className="border-t hover:bg-blue-50/50">
// //                         <td className="px-4 py-3">{index + 1}</td>
// //                         <td className="px-4 py-3 font-medium">#{task.project_id}</td>
// //                         <td className="px-4 py-3 font-medium">{task.engineer_name}</td>
// //                         <td className="px-4 py-3">₹ {task.test_rate || 0}</td>
// //                         <td className="px-4 py-3">{task.return_mode || "-"}</td>
// //                         <td className="px-4 py-3 text-xs">{task.return_address || "-"}</td>
// //                         <td className="px-4 py-3">{task.return_contact || "-"}</td>
// //                         <td className="px-4 py-3">{task.return_mobile || "-"}</td>
// //                         <td className="px-4 py-3 text-xs">{task.return_email || "-"}</td>
// //                         <td className="px-4 py-3 text-gray-600">
// //                           {task.assigned_at ? new Date(task.assigned_at).toLocaleDateString() : "-"}
// //                         </td>
// //                         <td className="px-4 py-3 text-center">
// //                           <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-medium">
// //                             ASSIGNED
// //                           </span>
// //                         </td>
// //                       </tr>
// //                     ))
// //                   )}
// //                 </tbody>
// //               </table>
// //             </div>
// //           </div>
// //         )}
// //       </div>
// //     </div>
// //   );
// // }

// // export default TaskAssignList;
// import { useState, useEffect } from "react";
// import axios from "axios";
// import { usePopup } from "../utils/PopupContext";

// function TaskAssignList() {
//   const [activeTab, setActiveTab] = useState("unassigned");
//   const [unassignedProjects, setUnassignedProjects] = useState([]);
//   const [assignedTasks, setAssignedTasks] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const { showPopup } = usePopup();

//   const token = localStorage.getItem("token");
//   const authHeader = { headers: { Authorization: `Bearer ${token}` } };
//   const BASE_URL = "/api";

//   useEffect(() => {
//     const loadData = async () => {
//       if (!token) {
//         showPopup("Please login first", { type: "error" });
//         return;
//       }

//       setLoading(true);
//       try {
//         const [unassignedRes, assignedRes] = await Promise.all([
//           axios.get(`${BASE_URL}/unassigned`, authHeader),
//           axios.get(`${BASE_URL}/task-assignments`, authHeader),
//         ]);

//         setUnassignedProjects(unassignedRes.data || []);
//         setAssignedTasks(assignedRes.data || []);
//       } catch (err) {
//         console.error(err);
//         showPopup("Failed to load tasks", { type: "error" });
//       } finally {
//         setLoading(false);
//       }
//     };

//     loadData();
//   }, [token]);

//   return (
// <div className="min-h-screen p-6 relative z-10">
//       <div className="max-w-7xl mx-auto space-y-6">
//         {/* Header - Same as UserList */}
//         <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-6 shadow flex items-center justify-between">
//           <div>
//             <h2 className="text-2xl font-semibold">Task Assignment List</h2>
//             <p className="text-sm opacity-90 mt-1">
//               View unassigned projects and all assigned tasks
//             </p>
//           </div>

//           {/* Premium Toggle on the right side */}
//           <div className="inline-flex bg-white/20 backdrop-blur-md rounded-2xl p-1 border border-white/30">
//             <button
//               onClick={() => setActiveTab("unassigned")}
//               className={`px-7 py-3 rounded-xl font-medium transition-all text-sm ${
//                 activeTab === "unassigned"
//                   ? "bg-white text-blue-700 shadow"
//                   : "text-white hover:bg-white/30"
//               }`}
//             >
//               Unassigned Projects
//             </button>
//             <button
//               onClick={() => setActiveTab("assigned")}
//               className={`px-7 py-3 rounded-xl font-medium transition-all text-sm ${
//                 activeTab === "assigned"
//                   ? "bg-white text-blue-700 shadow"
//                   : "text-white hover:bg-white/30"
//               }`}
//             >
//               Assigned Tasks
//             </button>
//           </div>
//         </div>

//         {loading && (
//           <div className="bg-white rounded-2xl p-12 text-center text-gray-500">
//             Loading tasks...
//           </div>
//         )}

//         {/* UNASSIGNED PROJECTS TABLE */}
//         {!loading && activeTab === "unassigned" && (
//           <div className="bg-white rounded-2xl shadow overflow-hidden">
//             <div className="overflow-x-auto">
//               <table className="w-full text-sm">
//                 <thead className="bg-blue-50">
//                   <tr>
//                     <th className="px-6 py-4 text-left">#</th>
//                     <th className="px-6 py-4 text-left">Project ID</th>
//                     <th className="px-6 py-4 text-left">Service</th>
//                     <th className="px-6 py-4 text-left">Project Type</th>
//                     <th className="px-6 py-4 text-left">Country</th>
//                     <th className="px-6 py-4 text-left">State</th>
//                     <th className="px-6 py-4 text-left">City</th>
//                     <th className="px-6 py-4 text-left">No. of Days</th>
//                     <th className="px-6 py-4 text-left">Deadline</th>
//                     <th className="px-6 py-4 text-left">Client ID</th>
//                     <th className="px-6 py-4 text-left">Pickup Type</th>
//                     <th className="px-6 py-4 text-left">Contact Person</th>
//                     <th className="px-6 py-4 text-left">Phone</th>
//                     <th className="px-6 py-4 text-left">Address</th>
//                     <th className="px-6 py-4 text-left">Project Date</th>
//                     <th className="px-6 py-4 text-left">Start Date</th>
//                     <th className="px-6 py-4 text-center">Status</th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {unassignedProjects.length === 0 ? (
//                     <tr>
//                       <td colSpan="17" className="text-center py-12 text-gray-500">
//                         No unassigned projects available
//                       </td>
//                     </tr>
//                   ) : (
//                     [...unassignedProjects]
//   .sort((a, b) => new Date(b.project_date) - new Date(a.project_date))
//   .map((p, index) => (
//                       <tr key={p.id} className="border-t hover:bg-blue-50/40">
//                         <td className="px-6 py-4">{index + 1}</td>
//                         <td className="px-6 py-4 font-medium">#{p.project_id}</td>
//                         <td className="px-6 py-4">{p.service || "-"}</td>
//                         <td className="px-6 py-4">{p.project_type}</td>
//                         <td className="px-6 py-4">{p.country || "-"}</td>
//                         <td className="px-6 py-4">{p.state || "-"}</td>
//                         <td className="px-6 py-4">{p.city || "-"}</td>
//                         <td className="px-6 py-4">{p.no_of_days || "-"}</td>
//                         <td className="px-6 py-4 text-red-600">
//                           {p.deadline ? new Date(p.deadline).toLocaleDateString() : "-"}
//                         </td>
//                         <td className="px-6 py-4">{p.client_id || "-"}</td>
//                         <td className="px-6 py-4">{p.pickup_type || "-"}</td>
//                         <td className="px-6 py-4">{p.contact_person || "-"}</td>
//                         <td className="px-6 py-4">{p.phone || "-"}</td>
//                         <td className="px-6 py-4 text-xs">{p.address || "-"}</td>
//                         <td className="px-6 py-4">{p.project_date ? new Date(p.project_date).toLocaleDateString() : "-"}</td>
//                         <td className="px-6 py-4">{p.start_date ? new Date(p.start_date).toLocaleDateString() : "-"}</td>
//                         <td className="px-6 py-4 text-center">
//                           <span className="bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-xs font-medium">
//                             UNASSIGNED
//                           </span>
//                         </td>
//                       </tr>
//                     ))
//                   )}
//                 </tbody>
//               </table>
//             </div>
//           </div>
//         )}

//         {/* ASSIGNED TASKS TABLE */}
//         {!loading && activeTab === "assigned" && (
//           <div className="bg-white rounded-2xl shadow overflow-hidden">
//             <div className="overflow-x-auto">
//               <table className="w-full text-sm">
//                 <thead className="bg-blue-50">
//                   <tr>
//                     <th className="px-4 py-3 text-left">#</th>
//                     <th className="px-4 py-3 text-left">Project ID</th>
//                     <th className="px-4 py-3 text-left">Engineer Name</th>
//                     <th className="px-4 py-3 text-left">Test Rate</th>
//                     <th className="px-4 py-3 text-left">Return Mode</th>
//                     <th className="px-4 py-3 text-left">Return Address</th>
//                     <th className="px-4 py-3 text-left">Return Contact</th>
//                     <th className="px-4 py-3 text-left">Return Mobile</th>
//                     <th className="px-4 py-3 text-left">Return Email</th>
//                     <th className="px-4 py-3 text-left">Assigned At</th>
//                     <th className="px-4 py-3 text-center">Status</th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {assignedTasks.length === 0 ? (
//                     <tr>
//                       <td colSpan="11" className="text-center py-12 text-gray-500">
//                         No assigned tasks yet
//                       </td>
//                     </tr>
//                   ) : (
//                     [...assignedTasks]
//   .sort((a, b) => new Date(b.assigned_at) - new Date(a.assigned_at))
//   .map((task, index) => (
//                       <tr key={task.id} className="border-t hover:bg-blue-50/40">
//                         <td className="px-4 py-3">{index + 1}</td>
//                         <td className="px-4 py-3 font-medium">#{task.project_id}</td>
//                         <td className="px-4 py-3 font-medium">{task.engineer_name}</td>
//                         <td className="px-4 py-3">₹ {task.test_rate || 0}</td>
//                         <td className="px-4 py-3">{task.return_mode || "-"}</td>
//                         <td className="px-4 py-3 text-xs">{task.return_address || "-"}</td>
//                         <td className="px-4 py-3">{task.return_contact || "-"}</td>
//                         <td className="px-4 py-3">{task.return_mobile || "-"}</td>
//                         <td className="px-4 py-3 text-xs">{task.return_email || "-"}</td>
//                         <td className="px-4 py-3 text-gray-600">
//                           {task.assigned_at ? new Date(task.assigned_at).toLocaleDateString() : "-"}
//                         </td>
//                         <td className="px-4 py-3 text-center">
//                           <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-medium">
//                             ASSIGNED
//                           </span>
//                         </td>
//                       </tr>
//                     ))
//                   )}
//                 </tbody>
//               </table>
//             </div>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }

// export default TaskAssignList;



import { useState, useEffect } from "react";
import axios from "axios";
import { usePopup } from "../utils/PopupContext";

function TaskAssignList() {
  const [activeTab, setActiveTab] = useState("unassigned");
  const [unassignedProjects, setUnassignedProjects] = useState([]);
  const [assignedTasks, setAssignedTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  // "Change engineer" popup
  const [moving, setMoving] = useState(null);           // the task being moved
  const [moveForm, setMoveForm] = useState({});
  const [engineers, setEngineers] = useState([]);
  const [busy, setBusy] = useState({});
  const [saving, setSaving] = useState(false);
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
        const [unassignedRes, assignedRes] = await Promise.all([
          axios.get(`${BASE_URL}/unassigned`, authHeader),
          axios.get(`${BASE_URL}/task-assignments`, authHeader),
        ]);

        setUnassignedProjects(unassignedRes.data || []);
        setAssignedTasks(assignedRes.data || []);
      } catch (err) {
        console.error(err);
        showPopup("Failed to load tasks", { type: "error" });
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [token, reload]);

  const openMove = async (task) => {
    setMoving(task);
    setMoveForm({
      engineer_id: "",
      return_mode: task.return_mode || "",
      return_address: task.return_address || "",
      return_contact: task.return_contact || "",
      return_mobile: task.return_mobile || "",
      return_email: task.return_email || "",
    });
    try {
      const [u, b] = await Promise.all([
        axios.get(`${BASE_URL}/users`, authHeader),
        axios.get(`${BASE_URL}/engineer-availability`, authHeader),
      ]);
      setEngineers((u.data || []).filter((x) => x.user_type === "engineer" && x.is_active));
      setBusy(b.data?.busy || {});
    } catch (err) {
      showPopup("Failed to load engineers", { type: "error" });
    }
  };

  const saveMove = async () => {
    if (!moveForm.engineer_id) {
      showPopup("Please choose the new engineer", { type: "error" });
      return;
    }
    setSaving(true);
    try {
      const res = await axios.post(`${BASE_URL}/tasks/${moving.id}/reassign`,
        { ...moveForm, engineer_id: Number(moveForm.engineer_id) }, authHeader);
      showPopup(res.data?.message || "Engineer changed", { type: "success" });
      setMoving(null);
      setReload((n) => n + 1);
    } catch (err) {
      showPopup(err.response?.data?.detail || "Could not change the engineer", { type: "error" });
    } finally {
      setSaving(false);
    }
  };

  return (
<div className="min-h-screen p-6 relative z-10">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header - Same as UserList */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-6 shadow flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-semibold">Task Assignment List</h2>
            <p className="text-sm opacity-90 mt-1">
              View unassigned projects and all assigned tasks
            </p>
          </div>

          {/* Premium Toggle on the right side */}
          <div className="inline-flex bg-white/20 backdrop-blur-md rounded-2xl p-1 border border-white/30">
            <button
              onClick={() => setActiveTab("unassigned")}
              className={`px-7 py-3 rounded-xl font-medium transition-all text-sm ${
                activeTab === "unassigned"
                  ? "bg-white text-blue-700 shadow"
                  : "text-white hover:bg-white/30"
              }`}
            >
              Unassigned Projects
            </button>
            <button
              onClick={() => setActiveTab("assigned")}
              className={`px-7 py-3 rounded-xl font-medium transition-all text-sm ${
                activeTab === "assigned"
                  ? "bg-white text-blue-700 shadow"
                  : "text-white hover:bg-white/30"
              }`}
            >
              Assigned Tasks
            </button>
          </div>
        </div>

        {loading && (
          <div className="bg-white rounded-2xl p-12 text-center text-gray-500">
            Loading tasks...
          </div>
        )}

        {/* UNASSIGNED PROJECTS TABLE */}
        {!loading && activeTab === "unassigned" && (
          <div className="bg-white rounded-2xl shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-blue-50">
                  <tr>
                    <th className="px-6 py-4 text-left">#</th>
                    <th className="px-6 py-4 text-left">Project Title</th>
                    <th className="px-6 py-4 text-left">Service</th>
                    <th className="px-6 py-4 text-left">Project Type</th>
                    <th className="px-6 py-4 text-left">Country</th>
                    <th className="px-6 py-4 text-left">State</th>
                    <th className="px-6 py-4 text-left">City</th>
                    <th className="px-6 py-4 text-left">No. of Days</th>
                    <th className="px-6 py-4 text-left">Deadline</th>
                    <th className="px-6 py-4 text-left">Client Name</th>
                    <th className="px-6 py-4 text-left">Pickup Type</th>
                    <th className="px-6 py-4 text-left">Contact Person</th>
                    <th className="px-6 py-4 text-left">Phone</th>
                    <th className="px-6 py-4 text-left">Address</th>
                    <th className="px-6 py-4 text-left">Project Date</th>
                    <th className="px-6 py-4 text-left">Start Date</th>
                    <th className="px-6 py-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {unassignedProjects.length === 0 ? (
                    <tr>
                      <td colSpan="17" className="text-center py-12 text-gray-500">
                        No unassigned projects available
                      </td>
                    </tr>
                  ) : (
                    unassignedProjects.map((p, index) => (
                      <tr key={p.id} className="border-t hover:bg-blue-50/40">
                        <td className="px-6 py-4">{index + 1}</td>
                        <td className="px-6 py-4 font-medium">{p.project_id}</td>
                        <td className="px-6 py-4">{p.service || "-"}</td>
                        <td className="px-6 py-4">{p.project_type}</td>
                        <td className="px-6 py-4">{p.country || "-"}</td>
                        <td className="px-6 py-4">{p.state || "-"}</td>
                        <td className="px-6 py-4">{p.city || "-"}</td>
                        <td className="px-6 py-4">{p.no_of_days || "-"}</td>
                        <td className="px-6 py-4 text-red-600">
                          {p.deadline ? new Date(p.deadline).toLocaleDateString() : "-"}
                        </td>
                        <td className="px-6 py-4">{p.client_name || "-"}</td>
                        <td className="px-6 py-4">{p.pickup_type || "-"}</td>
                        <td className="px-6 py-4">{p.contact_person || "-"}</td>
                        <td className="px-6 py-4">{p.phone || "-"}</td>
                        <td className="px-6 py-4 text-xs">{p.address || "-"}</td>
                        <td className="px-6 py-4">{p.project_date ? new Date(p.project_date).toLocaleDateString() : "-"}</td>
                        <td className="px-6 py-4">{p.start_date ? new Date(p.start_date).toLocaleDateString() : "-"}</td>
                        <td className="px-6 py-4 text-center">
                          <span className="bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-xs font-medium">
                            UNASSIGNED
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

        {/* ASSIGNED TASKS TABLE */}
        {!loading && activeTab === "assigned" && (
          <div className="bg-white rounded-2xl shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-blue-50">
                  <tr>
                    <th className="px-4 py-3 text-left">#</th>
                    <th className="px-4 py-3 text-left">Project Title</th>
                    <th className="px-4 py-3 text-left">Client Name</th>
                    <th className="px-4 py-3 text-left">Engineer Name</th>
                    <th className="px-4 py-3 text-left">Test Rate</th>
                    <th className="px-4 py-3 text-left">Return Mode</th>
                    <th className="px-4 py-3 text-left">Return Address</th>
                    <th className="px-4 py-3 text-left">Return Contact</th>
                    <th className="px-4 py-3 text-left">Return Mobile</th>
                    <th className="px-4 py-3 text-left">Return Email</th>
                    <th className="px-4 py-3 text-left">Assigned At</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {assignedTasks.length === 0 ? (
                    <tr>
                      <td colSpan="13" className="text-center py-12 text-gray-500">
                        No assigned tasks yet
                      </td>
                    </tr>
                  ) : (
                    assignedTasks.map((task, index) => (
                      <tr key={task.id} className="border-t hover:bg-blue-50/40">
                        <td className="px-4 py-3">{index + 1}</td>
                        <td className="px-4 py-3 font-medium">{task.project_id}</td>
                        <td className="px-4 py-3">{task.client_name || "-"}</td>
                        <td className="px-4 py-3 font-medium">{task.engineer_name}</td>
                        <td className="px-4 py-3">₹ {task.test_rate || 0}</td>
                        <td className="px-4 py-3">{task.return_mode || "-"}</td>
                        <td className="px-4 py-3 text-xs">{task.return_address || "-"}</td>
                        <td className="px-4 py-3">{task.return_contact || "-"}</td>
                        <td className="px-4 py-3">{task.return_mobile || "-"}</td>
                        <td className="px-4 py-3 text-xs">{task.return_email || "-"}</td>
                        <td className="px-4 py-3 text-gray-600">
                          {task.assigned_at ? new Date(task.assigned_at).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "-"}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-medium">
                            ASSIGNED
                          </span>
                          {task.subtask_count > 0 && (
                            <div className="text-xs text-gray-500 mt-1">{task.done_count}/{task.subtask_count} done</div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {task.can_reassign ? (
                            <button
                              onClick={() => openMove(task)}
                              className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs hover:bg-blue-700 whitespace-nowrap"
                            >
                              Change engineer
                            </button>
                          ) : (
                            <span className="text-xs text-gray-400">Completed</span>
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
      </div>

      {/* Change engineer popup */}
      {moving && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-semibold">Change engineer</h2>
            <p className="text-sm text-gray-600">
              <span translate="no">{moving.project_id}</span> — now with <b translate="no">{moving.engineer_name}</b>
            </p>
            <div className={`text-sm rounded-lg px-3 py-2 ${moving.done_count > 0 ? "bg-amber-50 text-amber-800" : "bg-blue-50 text-blue-800"}`}>
              {moving.done_count > 0
                ? `${moving.done_count} of ${moving.subtask_count} subtask(s) are done. They stay with ${moving.engineer_name}; the ${moving.subtask_count - moving.done_count} unfinished subtask(s) go to the new engineer as a new task.`
                : "Nothing is done yet, so the whole task moves to the new engineer."}
              {" "}The new engineer collects the device first, unless he already did on this project.
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">New engineer *</label>
              <select
                value={moveForm.engineer_id}
                onChange={(e) => setMoveForm({ ...moveForm, engineer_id: e.target.value })}
                className="w-full bg-gray-50 border px-3 py-2 rounded-lg"
              >
                <option value="">Select Engineer</option>
                {engineers.filter((e) => e.id !== moving.engineer_id).map((e) => {
                  const b = busy[String(e.id)];
                  return (
                    <option key={e.id} value={e.id} disabled={b !== undefined}>
                      {b !== undefined ? `${e.name} (🔒 ${b})` : e.name}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Return Details</label>
              <select
                value={moveForm.return_mode}
                onChange={(e) => setMoveForm({ ...moveForm, return_mode: e.target.value })}
                className="w-full bg-gray-50 border px-3 py-2 rounded-lg"
              >
                <option value="">Return Mode</option>
                <option value="By Hand">By Hand</option>
                <option value="Courier">Courier</option>
              </select>
              {[["return_address", "Address"], ["return_contact", "Contact Person Name"],
                ["return_mobile", "Mobile Number"], ["return_email", "Email"]].map(([k, ph]) => (
                <input
                  key={k}
                  placeholder={ph}
                  value={moveForm[k]}
                  onChange={(e) => setMoveForm({ ...moveForm, [k]: e.target.value })}
                  className="w-full bg-gray-50 border px-3 py-2 rounded-lg"
                />
              ))}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setMoving(null)} className="px-5 py-2 bg-gray-300 rounded-lg hover:bg-gray-400">
                Cancel
              </button>
              <button
                onClick={saveMove}
                disabled={saving}
                className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Change engineer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TaskAssignList;