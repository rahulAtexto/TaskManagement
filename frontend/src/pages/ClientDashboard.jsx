// import { useEffect, useState, useMemo } from "react";
// import axios from "axios";
// import TopBar from "../components/TopBar";
// import { useNavigate } from "react-router-dom";

// function ClientDashboard() {
//   const [projects, setProjects] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [timePeriod, setTimePeriod] = useState("all");
//   const [showDelayedPopup, setShowDelayedPopup] = useState(false);

//   const navigate = useNavigate();
//   const username = localStorage.getItem("username") || "Client";

//   const API = "http://127.0.0.1:8000/api";

//   useEffect(() => {
//     const token = localStorage.getItem("token");
//     if (!token) {
//       setLoading(false);
//       return;
//     }

//     axios.get(`${API}/client-projects`, {
//       headers: { Authorization: `Bearer ${token}` }
//     })
//     .then(res => setProjects(res.data || []))
//     .catch(err => console.error("Client projects error:", err))
//     .finally(() => setLoading(false));
//   }, []);

//   // ==================== FILTER LOGIC ====================
//   const filteredProjects = useMemo(() => {
//     if (timePeriod === "all") return projects;

//     const now = new Date();
//     let startDate = new Date();

//     switch (timePeriod) {
//       case "daily": startDate.setDate(now.getDate() - 1); break;
//       case "weekly": startDate.setDate(now.getDate() - 7); break;
//       case "monthly": startDate.setMonth(now.getMonth() - 1); break;
//       case "yearly": startDate.setFullYear(now.getFullYear() - 1); break;
//       default: return projects;
//     }

//     return projects.filter(project => {
//       const projectDate = new Date(
//         project.created_at || project.start_date || project.updated_at || project.date
//       );
//       return !isNaN(projectDate.getTime()) && projectDate >= startDate;
//     });
//   }, [projects, timePeriod]);

//   const totalProjects = filteredProjects.length;
//   const completedProjects = filteredProjects.filter(p => 
//     p.status?.toLowerCase() === "completed" || p.is_completed === true
//   ).length;

//   const activeProjects = totalProjects - completedProjects;

//   const today = new Date();
//   today.setHours(0, 0, 0, 0);

//   const delayedProjectList = projects.filter(project => {
//     if (project.status?.toLowerCase() === "completed" || project.is_completed === true) {
//       return false;
//     }
//     const deadline = project.deadline || project.due_date || project.end_date;
//     if (!deadline) return false;

//     const dueDate = new Date(deadline);
//     dueDate.setHours(0, 0, 0, 0);
//     return dueDate < today;
//   });

//   const delayedProjects = delayedProjectList.length;

//   // Navigate to Project List Page
//   const goToProjectList = () => {
//     navigate("/project-list");
//     setShowDelayedPopup(false);
//   };

//   return (
//   <div className="min-h-screen p-6 relative z-10 space-y-4">
//       <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
//         <TopBar />
//       </div>

//       <div className="bg-white rounded-2xl shadow-sm p-6">
//         {/* Welcome */}
//         {/* <div className="bg-gradient-to-r from-indigo-600 to-indigo-400 text-white rounded-xl p-6 mb-6">
//           <h1 className="text-2xl font-semibold">
//             Welcome back, {username}
//           </h1>
//           <p className="text-sm mt-1 opacity-90">
//             Manage your projects and track progress easily.
//           </p>
//         </div> */}

//         {/* Quick Actions */}
//         <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-6 mb-8 shadow-sm">
//           <h2 className="font-semibold text-lg mb-4 text-indigo-800">Quick Actions</h2>
//           <div className="flex flex-wrap gap-4">
//             <button
//               onClick={() => navigate("/add-project")}
//               className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 shadow-sm"
//             >
//               + Create Project
//             </button>
//             <button
//               onClick={() => navigate("/project-list")}
//               className="bg-gray-800 text-white px-6 py-2 rounded-lg hover:bg-black shadow-sm"
//             >
//               View Projects
//             </button>
//           </div>
//         </div>

//         {/* Time Period Toggle */}
//         <div className="flex justify-end mb-6">
//           <div className="inline-flex bg-gray-100 rounded-xl border border-gray-200 p-1 shadow-sm">
//             {["daily", "weekly", "monthly", "yearly", "all"].map((period) => (
//               <button
//                 key={period}
//                 onClick={() => setTimePeriod(period)}
//                 className={`px-5 py-2.5 text-sm font-medium rounded-[10px] transition-all ${
//                   timePeriod === period
//                     ? "bg-indigo-600 text-white shadow-sm"
//                     : "text-gray-600 hover:bg-white hover:shadow-sm"
//                 }`}
//               >
//                 {period === "all" ? "All Time" : period.charAt(0).toUpperCase() + period.slice(1)}
//               </button>
//             ))}
//           </div>
//         </div>

//         {/* KPI CARDS */}
//         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
//           <div className="bg-white border rounded-xl p-6 shadow hover:shadow-md transition">
//             <p className="text-gray-500 text-sm">Total Projects</p>
//             <h2 className="text-3xl font-bold mt-2">{totalProjects}</h2>
//           </div>

//           <div className="bg-yellow-50 border rounded-xl p-6 shadow hover:shadow-md transition">
//             <p className="text-gray-500 text-sm">Active Projects</p>
//             <h2 className="text-3xl font-bold text-yellow-600 mt-2">
//               {activeProjects}
//             </h2>
//           </div>

//           {/* Delayed Projects - Clickable to Project List */}
//           <div 
//             className="bg-red-50 border border-red-100 rounded-xl p-6 shadow hover:shadow-md transition relative cursor-pointer"
//             onMouseEnter={() => setShowDelayedPopup(true)}
//             onMouseLeave={() => setShowDelayedPopup(false)}
//           >
//             <p className="text-gray-500 text-sm">Delayed Projects</p>
//             <h2 className={`text-3xl font-bold mt-2 ${delayedProjects > 0 ? "text-red-600 animate-pulse" : "text-gray-400"}`}>
//               {delayedProjects}
//             </h2>

//             {showDelayedPopup && delayedProjects > 0 && (
//               <div className="absolute z-50 bg-white border border-red-200 shadow-2xl rounded-xl p-4 w-80 bottom-full mb-3 right-0 max-h-[380px] overflow-hidden">
//                 <div className="font-semibold text-red-700 mb-3 flex items-center gap-2 border-b pb-2">
//                   Delayed Projects ({delayedProjects})
//                 </div>
                
//                 <div className="max-h-72 overflow-auto pr-2 space-y-3 text-sm">
//                   {delayedProjectList.map((project, index) => (
//                     <div 
//                       key={project.id || index}
//                       onClick={goToProjectList}
//                       className="border-l-4 border-red-500 pl-3 py-2 hover:bg-red-50 rounded-r transition cursor-pointer"
//                     >
//                       <div className="font-medium text-gray-800">
//                         {project.project_id}
//                       </div>
//                       <div className="text-red-600 text-xs mt-1">
//                         Due: {new Date(project.deadline || project.due_date || project.end_date).toLocaleDateString()}
//                       </div>
//                     </div>
//                   ))}
//                 </div>
//               </div>
//             )}
//           </div>

//           <div className="bg-green-50 border rounded-xl p-6 shadow hover:shadow-md transition">
//             <p className="text-gray-500 text-sm">Completed Projects</p>
//             <h2 className="text-3xl font-bold text-green-600 mt-2">
//               {completedProjects}
//             </h2>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

// export default ClientDashboard;
import { useEffect, useState, useMemo } from "react";
import axios from "axios";
import TopBar from "../components/TopBar";
import { useNavigate } from "react-router-dom";

function ClientDashboard() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timePeriod, setTimePeriod] = useState("all");
  const [showDelayedPopup, setShowDelayedPopup] = useState(false);

  const navigate = useNavigate();
  const username = localStorage.getItem("username") || "Client";

  const API = "/api";

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setLoading(false);
      return;
    }

    axios.get(`${API}/client-projects`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => setProjects(res.data || []))
    .catch(err => console.error("Client projects error:", err))
    .finally(() => setLoading(false));
  }, []);

  // ==================== FILTER LOGIC ====================
  const filteredProjects = useMemo(() => {
    if (timePeriod === "all") return projects;

    const now = new Date();
    let startDate = new Date();

    switch (timePeriod) {
      case "daily": startDate.setDate(now.getDate() - 1); break;
      case "weekly": startDate.setDate(now.getDate() - 7); break;
      case "monthly": startDate.setMonth(now.getMonth() - 1); break;
      case "yearly": startDate.setFullYear(now.getFullYear() - 1); break;
      default: return projects;
    }

    return projects.filter(project => {
      const projectDate = new Date(
        project.created_at || project.start_date || project.updated_at || project.date
      );
      return !isNaN(projectDate.getTime()) && projectDate >= startDate;
    });
  }, [projects, timePeriod]);

  const totalProjects = filteredProjects.length;
  const completedProjects = filteredProjects.filter(p => 
    p.status?.toLowerCase() === "completed" || p.is_completed === true
  ).length;

  const activeProjects = totalProjects - completedProjects;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const delayedProjectList = projects.filter(project => {
    if (project.status?.toLowerCase() === "completed" || project.is_completed === true) {
      return false;
    }
    const deadline = project.deadline || project.due_date || project.end_date;
    if (!deadline) return false;

    const dueDate = new Date(deadline);
    dueDate.setHours(0, 0, 0, 0);
    return dueDate < today;
  });

  const delayedProjects = delayedProjectList.length;

  const goToProjectList = () => {
    navigate("/project-list");
    setShowDelayedPopup(false);
  };

  return (
    <div className="min-h-full p-1 sm:p-4 lg:p-6 relative z-10 space-y-6">
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <TopBar />
      </div>

      <div className="max-w-7xl mx-auto space-y-8">
        {/* Quick Actions */}
        <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-6 shadow-sm">
          <h2 className="font-semibold text-lg mb-4 text-indigo-800">Quick Actions</h2>
          <div className="flex flex-wrap gap-4">
            <button
              onClick={() => navigate("/add-project")}
              className="bg-indigo-600 text-white px-6 py-3 rounded-xl hover:bg-indigo-700 shadow-sm font-medium"
            >
              + Create Project
            </button>
            <button
              onClick={() => navigate("/project-list")}
              className="bg-gray-800 text-white px-6 py-3 rounded-xl hover:bg-black shadow-sm font-medium"
            >
              View All Projects
            </button>
          </div>
        </div>

       

        {/* KPI CARDS - MATCHING MAIN DASHBOARD STYLE */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex justify-between items-center mb-6 flex-wrap gap-3">
            
            <div>
              <h2 className="text-lg font-semibold text-gray-800">Project Overview</h2>
              <p className="text-sm text-gray-500 mt-1">Your project performance summary</p>
            </div>
          </div>
 {/* Time Period Toggle */}
<div className="flex justify-end mt-4 mb-6">          <div className="inline-flex flex-wrap max-w-full bg-gray-100 rounded-xl border border-gray-200 p-1 shadow-sm space">
            {["daily", "weekly", "monthly", "yearly", "all"].map((period) => (
              <button
                key={period}
                onClick={() => setTimePeriod(period)}
                className={`px-3 sm:px-5 py-2.5 text-sm font-medium rounded-[10px] transition-all ${
                  timePeriod === period
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-gray-600 hover:bg-white hover:shadow-sm"
                }`}
              >
                {period === "all" ? "All Time" : period.charAt(0).toUpperCase() + period.slice(1)}
              </button>
            ))}
          </div>
        </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Total Projects */}
            <div className="bg-gradient-to-br from-blue-50 to-white border border-blue-100 rounded-2xl p-6 hover:border-blue-200 transition-all duration-200">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Total Projects</p>
                  <h2 className="text-4xl font-semibold text-gray-900 mt-3">{totalProjects}</h2>
                </div>
                <div className="w-3 h-12 rounded-full bg-blue-500"></div>
              </div>
            </div>

            {/* Active Projects */}
            <div className="bg-gradient-to-br from-amber-50 to-white border border-amber-100 rounded-2xl p-6 hover:border-amber-200 transition-all duration-200">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Active Projects</p>
                  <h2 className="text-4xl font-semibold text-amber-600 mt-3">{activeProjects}</h2>
                </div>
                <div className="w-3 h-12 rounded-full bg-amber-500"></div>
              </div>
            </div>

            {/* Delayed Projects - Clickable with Popup */}
            <div 
              className="bg-gradient-to-br from-red-50 to-white border border-red-100 rounded-2xl p-6 hover:border-red-200 transition-all duration-200 relative cursor-pointer"
              onMouseEnter={() => setShowDelayedPopup(true)}
              onMouseLeave={() => setShowDelayedPopup(false)}
              onClick={goToProjectList}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Delayed Projects</p>
                  <h2 className={`text-4xl font-semibold mt-3 ${delayedProjects > 0 ? "text-red-600 animate-pulse" : "text-gray-400"}`}>
                    {delayedProjects}
                  </h2>
                </div>
                <div className="w-3 h-12 rounded-full bg-red-500"></div>
              </div>

              {/* Delayed Projects Popup */}
              {showDelayedPopup && delayedProjects > 0 && (
                <div className="absolute z-50 bg-white border border-red-200 shadow-2xl rounded-xl p-4 w-80 bottom-full mb-3 right-0 max-h-[380px] overflow-hidden">
                  <div className="font-semibold text-red-700 mb-3 flex items-center gap-2 border-b pb-2">
                    Delayed Projects ({delayedProjects})
                  </div>
                  
                  <div className="max-h-72 overflow-auto pr-2 space-y-3 text-sm">
                    {delayedProjectList.map((project, index) => (
                      <div 
                        key={project.id || index}
                        className="border-l-4 border-red-500 pl-3 py-2 hover:bg-red-50 rounded-r transition"
                      >
                        <div className="font-medium text-gray-800">
                          {project.project_id || project.name}
                        </div>
                        <div className="text-red-600 text-xs mt-1">
                          Due: {new Date(project.deadline || project.due_date || project.end_date).toLocaleDateString()}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Completed Projects */}
            <div className="bg-gradient-to-br from-emerald-50 to-white border border-emerald-100 rounded-2xl p-6 hover:border-emerald-200 transition-all duration-200">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Completed Projects</p>
                  <h2 className="text-4xl font-semibold text-emerald-600 mt-3">{completedProjects}</h2>
                </div>
                <div className="w-3 h-12 rounded-full bg-emerald-500"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ClientDashboard;