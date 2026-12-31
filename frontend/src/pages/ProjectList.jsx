// // import React, { useState, useMemo, useEffect } from "react";
// // import axios from "axios";
// // import * as XLSX from "xlsx";
// // import { saveAs } from "file-saver";

// // const BASE_URL = "/api";

// // function ProjectList() {
// //   const [projects, setProjects] = useState([]);
// //   const [selectedProject, setSelectedProject] = useState(null);
// //   const [report, setReport] = useState(null);

// //   const [loading, setLoading] = useState(false);
// //   const [loadingReport, setLoadingReport] = useState(false);
// //   const [error, setError] = useState("");

// //   const token = localStorage.getItem("token");
// //   const authHeader = useMemo(
// //     () => ({ headers: { Authorization: `Bearer ${token}` } }),
// //     [token]
// //   );

// //   useEffect(() => {
// //     if (token) loadProjects();
// //   }, [token]);

// //   // Load Client Projects
// //   const loadProjects = async () => {
// //     try {
// //       setLoading(true);
// //       setError("");
// //       const res = await axios.get(`${BASE_URL}/client-projects`, authHeader);
// //       setProjects(res.data);
// //     } catch (err) {
// //       console.error(err);
// //       if (err.response?.status === 401) {
// //         alert("Session expired. Please login again.");
// //         localStorage.removeItem("token");
// //         window.location.href = "/login";
// //       } else {
// //         setError("Failed to load your projects");
// //       }
// //     } finally {
// //       setLoading(false);
// //     }
// //   };

// //   // Fetch Project Report
// //   const fetchProjectReport = async (project) => {
// //     try {
// //       setSelectedProject(project);
// //       setLoadingReport(true);
// //       setError("");
// //       setReport(null);

// //       const res = await axios.get(
// //         `${BASE_URL}/projects/${encodeURIComponent(project.project_id)}/report`,
// //         authHeader
// //       );

// //       setReport(res.data);
// //     } catch (err) {
// //       console.error(err);
// //       if (err.response?.status === 403) {
// //         setError("You are not authorized to view this project report.");
// //       } else if (err.response?.status === 404) {
// //         setError("Project not found.");
// //       } else {
// //         setError(err.response?.data?.detail || "Failed to load report");
// //       }
// //       setSelectedProject(null);
// //     } finally {
// //       setLoadingReport(false);
// //     }
// //   };

// //   const handleBack = () => {
// //     setSelectedProject(null);
// //     setReport(null);
// //     setError("");
// //   };

// //   // Excel Download
// //   const generateExcel = (reportData, projectId) => {
// //     if (!reportData) return;

// //     const workbook = XLSX.utils.book_new();

// //     // Summary Sheet
// //     const summary = [
// //       {
// //         "Project ID": reportData.project_id || "-",
// //         "Service No": reportData.service || "-",
// //         "Project Name": reportData.project_name || "-",
// //         "Project Type": reportData.project_type || "-",
// //         "Client Name": reportData.client_name || "-",
// //         "Total Working Hours": reportData.total_working_hours || 0,
// //         "Billed Days": reportData.total_billed_days || 0,
// //         "Total Amount (₹)": reportData.total_amount || 0,
// //         "Overall Start": reportData.overall_start_time || "-",
// //         "Overall End": reportData.overall_end_time || "-",
// //         "Deadline": reportData.deadline || "-",
// //       },
// //     ];

// //     // Subtasks Sheet
// //     const subtasks = (reportData.subtasks || []).map((sub, i) => ({
// //       "Sr No": i + 1,
// //       "Subtask Name": sub.subtask_name || "-",
// //       "Category": sub.category || "-",
// //       "Start Time": sub.start_time || "-",
// //       "End Time": sub.end_time || "In Progress",
// //       "Duration (hrs)": sub.duration_hours || 0,
// //       "Remarks": sub.remarks || "-",
// //     }));

// //     XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(summary), "Summary");
// //     XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(subtasks), "Subtasks");

// //     const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
// //     const fileData = new Blob([excelBuffer], {
// //       type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
// //     });

// //     saveAs(fileData, `Project_Report_${projectId}.xlsx`);
// //   };

// //   return (
// //     <div className="min-h-screen p-6 relative z-10 space-y-6">
// //     <div className="max-w-7xl mx-auto space-y-6">

// //       {/* HEADER */}
// //       <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-6 shadow">
// //         <div className="flex justify-between items-center">
// //           <div>
// //             <h2 className="text-2xl font-semibold">Project Reports</h2>
// //             <p className="text-sm opacity-90 mt-1">
// //               View all client projects and detailed execution reports
// //             </p>
// //           </div>

// //           <div className="flex gap-3">
// //             {!selectedProject && (
// //               <button
// //                 onClick={loadProjects}
// //                 className="bg-white text-blue-700 px-5 py-2 rounded-xl font-medium hover:bg-blue-50"
// //               >
// //                 Refresh
// //               </button>
// //             )}

// //             {selectedProject && (
// //               <>
// //                 <button
// //                   onClick={() =>
// //                     generateExcel(report, selectedProject.project_id)
// //                   }
// //                   className="bg-green-600 text-white px-5 py-2 rounded-xl font-medium hover:bg-green-700"
// //                 >
// //                   Export Excel
// //                 </button>

// //                 <button
// //                   onClick={handleBack}
// //                   className="bg-white text-blue-700 px-5 py-2 rounded-xl font-medium hover:bg-blue-50"
// //                 >
// //                   ← Back To List
// //                 </button>
// //               </>
// //             )}
// //           </div>
// //         </div>
// //       </div>

// //       {/* ERROR */}
// //       {error && (
// //         <div className="bg-red-100 border border-red-300 text-red-700 px-5 py-4 rounded-2xl">
// //           {error}
// //         </div>
// //       )}

// //       {/* PROJECT LIST */}
// //       {!selectedProject && (
// //         <div className="bg-white rounded-2xl shadow overflow-hidden">

// //           <div className="px-6 py-5 border-b bg-blue-50 flex justify-between items-center">
// //             <div>
// //               <h3 className="text-xl font-semibold text-gray-800">
// //                 All Projects
// //               </h3>

// //               <p className="text-sm text-gray-500 mt-1">
// //                 Click any project to view detailed report
// //               </p>
// //             </div>

// //             <div className="text-sm text-gray-500">
// //               Total: {projects.length}
// //             </div>
// //           </div>

// //           {loading ? (
// //             <div className="p-20 text-center">
// //               Loading Projects...
// //             </div>
// //           ) : (
// //             <div className="overflow-x-auto">
// //               <table className="w-full text-sm">
// //                 <thead className="bg-blue-50">
// //                   <tr>
// //                     <th className="px-5 py-3 text-left">#</th>
// //                     <th className="px-5 py-3 text-left">Project ID</th>
// //                     <th className="px-5 py-3 text-left">Service</th>
// //                     <th className="px-5 py-3 text-left">Type</th>
// //                     <th className="px-5 py-3 text-left">Location</th>
// //                     <th className="px-5 py-3 text-left">Deadline</th>
// //                     <th className="px-5 py-3 text-center">Actions</th>
// //                   </tr>
// //                 </thead>

// //                 <tbody>
// //                   {projects.map((project, index) => (
// //                     <tr
// //                       key={project.project_id}
// //                       className="border-t hover:bg-blue-50/40"
// //                     >
// //                       <td className="px-5 py-3">
// //                         {index + 1}
// //                       </td>

// //                       <td className="px-5 py-3 font-semibold text-blue-700">
// //                         {project.project_id}
// //                       </td>

// //                       <td className="px-5 py-3">
// //                         {project.service || "—"}
// //                       </td>

// //                       <td className="px-5 py-3">
// //                         {project.project_type || "—"}
// //                       </td>

// //                       <td className="px-5 py-3">
// //                         {project.city}, {project.state}
// //                       </td>

// //                       <td className="px-5 py-3">
// //                         {project.deadline
// //                           ? new Date(project.deadline).toLocaleDateString()
// //                           : "—"}
// //                       </td>

// //                       <td className="px-5 py-3 text-center">
// //                         <div className="flex justify-center gap-2">

// //                           <button
// //                             onClick={() => fetchProjectReport(project)}
// //                             className="px-4 py-1.5 text-xs rounded-lg bg-blue-600 text-white hover:bg-blue-700"
// //                           >
// //                             Open
// //                           </button>

// //                           <button
// //                             onClick={() =>
// //                               axios
// //                                 .get(
// //                                   `${BASE_URL}/projects/${encodeURIComponent(project.project_id)}/report`,
// //                                   authHeader
// //                                 )
// //                                 .then((res) =>
// //                                   generateExcel(
// //                                     res.data,
// //                                     project.project_id
// //                                   )
// //                                 )
// //                             }
// //                             className="px-4 py-1.5 text-xs rounded-lg bg-green-600 text-white hover:bg-green-700"
// //                           >
// //                             Excel
// //                           </button>

// //                         </div>
// //                       </td>
// //                     </tr>
// //                   ))}
// //                 </tbody>
// //               </table>
// //             </div>
// //           )}
// //         </div>
// //       )}

// //       {/* REPORT VIEW */}
// //       {selectedProject && (
// //         <div className="bg-white rounded-2xl shadow p-6">

// //           {loadingReport ? (
// //             <div className="p-20 text-center">
// //               Loading Report...
// //             </div>
// //           ) : report ? (
// //             <>
// //               <h3 className="text-2xl font-semibold mb-6">
// //                 Project Report #{report.project_id}
// //               </h3>

// //               {/* SUMMARY CARDS */}
// //               <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">

// //                 <div className="bg-gray-50 p-4 rounded-xl">
// //                   <p className="text-xs text-gray-500">Project</p>
// //                   <p className="font-medium">
// //                     {report.project_name}
// //                   </p>
// //                 </div>

// //                 <div className="bg-gray-50 p-4 rounded-xl">
// //                   <p className="text-xs text-gray-500">Client</p>
// //                   <p className="font-medium">
// //                     {report.client_name}
// //                   </p>
// //                 </div>

// //                 <div className="bg-gray-50 p-4 rounded-xl">
// //                   <p className="text-xs text-gray-500">Billed Days</p>
// //                   <p className="font-medium">
// //                     {report.total_billed_days}
// //                   </p>
// //                 </div>

// //                 <div className="bg-gray-50 p-4 rounded-xl">
// //                   <p className="text-xs text-gray-500">Total Amount</p>
// //                   <p className="text-xl font-bold text-green-600">
// //                     ₹{report.total_amount}
// //                   </p>
// //                 </div>

// //               </div>

// //               {/* SUBTASKS */}
// //               <h4 className="text-lg font-semibold mb-3">
// //                 Subtasks ({report.subtasks?.length || 0})
// //               </h4>

// //               <div className="overflow-x-auto">
// //                 <table className="w-full text-sm border">

// //                   <thead className="bg-gray-100">
// //                     <tr>
// //                       <th className="px-4 py-3 text-left">Sr</th>
// //                       <th className="px-4 py-3 text-left">Subtask</th>
// //                       <th className="px-4 py-3 text-left">Start</th>
// //                       <th className="px-4 py-3 text-left">End</th>
// //                       <th className="px-4 py-3 text-right">Hours</th>
// //                       <th className="px-4 py-3 text-left">Remarks</th>
// //                     </tr>
// //                   </thead>

// //                   <tbody>
// //                     {(report.subtasks || []).map((sub, i) => (
// //                       <tr key={i} className="border-t">

// //                         <td className="px-4 py-3">
// //                           {i + 1}
// //                         </td>

// //                         <td className="px-4 py-3">
// //                           {sub.subtask_name}
// //                         </td>

// //                         <td className="px-4 py-3">
// //                           {sub.start_time || "-"}
// //                         </td>

// //                         <td className="px-4 py-3">
// //                           {sub.end_time || "Running"}
// //                         </td>

// //                         <td className="px-4 py-3 text-right">
// //                           {sub.duration_hours || 0}
// //                         </td>

// //                         <td className="px-4 py-3">
// //                           {sub.remarks || "-"}
// //                         </td>

// //                       </tr>
// //                     ))}
// //                   </tbody>

// //                 </table>
// //               </div>
// //             </>
// //           ) : null}
// //         </div>
// //       )}
// //     </div>
// //   </div>
// // );
// // }

// // export default ProjectList;

// import React, { useState, useMemo, useEffect } from "react";
// import axios from "axios";
// import * as XLSX from "xlsx";
// import { saveAs } from "file-saver";

// const BASE_URL = "/api";

// function ProjectList() {
//   const [projects, setProjects] = useState([]);
//   const [selectedProject, setSelectedProject] = useState(null);
//   const [report, setReport] = useState(null);

//   const [loading, setLoading] = useState(false);
//   const [loadingReport, setLoadingReport] = useState(false);
//   const [error, setError] = useState("");

//   const token = localStorage.getItem("token");
//   const authHeader = useMemo(
//     () => ({ headers: { Authorization: `Bearer ${token}` } }),
//     [token]
//   );

//   useEffect(() => {
//     if (token) loadProjects();
//   }, [token]);

//   const loadProjects = async () => {
//     try {
//       setLoading(true);
//       setError("");
//       const res = await axios.get(`${BASE_URL}/client-projects`, authHeader);
//       setProjects(res.data);
//     } catch (err) {
//       console.error(err);
//       if (err.response?.status === 401) {
//         alert("Session expired. Please login again.");
//         localStorage.removeItem("token");
//         window.location.href = "/login";
//       } else {
//         setError("Failed to load your projects");
//       }
//     } finally {
//       setLoading(false);
//     }
//   };

//   const fetchProjectReport = async (project) => {
//     try {
//       setSelectedProject(project);
//       setLoadingReport(true);
//       setError("");
//       setReport(null);

//       const projectId = project.project_id || project.id;

//       const res = await axios.get(
//         `${BASE_URL}/client-projects/${encodeURIComponent(projectId)}/report`,
//         authHeader
//       );

//       setReport(res.data);
//     } catch (err) {
//       console.error(err);
//       setError(err.response?.data?.detail || "Failed to load report");
//       setSelectedProject(null);
//     } finally {
//       setLoadingReport(false);
//     }
//   };

//   const handleBack = () => {
//     setSelectedProject(null);
//     setReport(null);
//     setError("");
//   };

//   const generateExcel = (reportData, projectId) => {
//     if (!reportData) return;

//     const workbook = XLSX.utils.book_new();

//     const summary = [
//       {
//         "Project ID": reportData.project_id || "-",
//         "Service No": reportData.service || "-",
//         "Project Name": reportData.project_name || "-",
//         "Project Type": reportData.project_type || "-",
//         "Total Working Hours": reportData.total_working_hours || 0,
//         "Billed Days": reportData.total_billed_days || 0,
//         "Total Amount (₹)": reportData.total_amount || 0,
//       },
//     ];

//     const subtasks = (reportData.subtasks || []).map((sub, i) => ({
//       "Sr No": i + 1,
//       "Subtask Name": sub.subtask_name || "-",
//       "Start Time": sub.start_time || "-",
//       "End Time": sub.end_time || "In Progress",
//       "Duration (hrs)": sub.duration_hours || 0,
//       "Remarks": sub.remarks || "-",
//     }));

//     XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(summary), "Summary");
//     XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(subtasks), "Subtasks");

//     const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
//     const fileData = new Blob([excelBuffer], {
//       type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
//     });

//     saveAs(fileData, `Project_Report_${projectId}.xlsx`);
//   };

//   return (
//     <div className="min-h-screen p-6 relative z-10 space-y-6">
//       <div className="max-w-7xl mx-auto space-y-6">

//         {/* HEADER */}
//         <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-6 shadow">
//           <div className="flex justify-between items-center">
//             <div>
//               <h2 className="text-2xl font-semibold">Project Reports and Lists</h2>
//               <p className="text-sm opacity-90 mt-1">
//                 View all client projects and detailed execution reports
//               </p>
//             </div>
//           </div>
//         </div>

//         {error && (
//           <div className="bg-red-100 border border-red-300 text-red-700 px-5 py-4 rounded-2xl">
//             {error}
//           </div>
//         )}

//         {/* PROJECT LIST */}
//         {!selectedProject && (
//           <div className="bg-white rounded-2xl shadow overflow-hidden">
//             <div className="px-6 py-5 border-b bg-blue-50 flex justify-between items-center">
//               <div>
//                 <h3 className="text-xl font-semibold text-gray-800">All Projects</h3>
//                 <p className="text-sm text-gray-500 mt-1">
//                   Click any project to view detailed report
//                 </p>
//               </div>
//               <div className="text-sm text-gray-500">Total: {projects.length}</div>
//             </div>

//             {loading ? (
//               <div className="p-20 text-center">Loading Projects...</div>
//             ) : (
//               <div className="overflow-x-auto">
//                 <table className="w-full text-sm">
//                   <thead className="bg-blue-50">
//                     <tr>
//                       <th className="px-6 py-4 text-left font-medium">#</th>
//                       <th className="px-6 py-4 text-left font-medium">Actions</th>
//                       <th className="px-6 py-4 text-left font-medium">Project ID</th>
//                       <th className="px-6 py-4 text-left font-medium">Service</th>
//                       <th className="px-6 py-4 text-left font-medium">Type</th>
//                       <th className="px-6 py-4 text-left font-medium">Location</th>
//                       <th className="px-6 py-4 text-left font-medium">Deadline</th>
//                     </tr>
//                   </thead>

//                   <tbody className="divide-y divide-gray-100">
//                     {projects.map((project, index) => (
//                       <tr key={project.project_id} className="hover:bg-blue-50/50 transition-colors">
//                         <td className="px-6 py-4 font-medium text-gray-700">{index + 1}</td>
//                         <td className="px-6 py-4">
//                           <button
//                             onClick={() => fetchProjectReport(project)}
//                             className="px-5 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
//                           >
//                             Open Report
//                           </button>
//                         </td>
//                         <td className="px-6 py-4 font-semibold text-blue-700">{project.project_id}</td>
//                         <td className="px-6 py-4">{project.service || "—"}</td>
//                         <td className="px-6 py-4">{project.project_type || "—"}</td>
//                         <td className="px-6 py-4">
//                           {project.city || ""}, {project.state || ""}
//                         </td>
//                         <td className="px-6 py-4 text-gray-600">
//                           {project.deadline ? new Date(project.deadline).toLocaleDateString("en-IN") : "—"}
//                         </td>
//                       </tr>
//                     ))}
//                   </tbody>
//                 </table>
//               </div>
//             )}
//           </div>
//         )}

//         {/* REPORT VIEW - Clean & Compact */}
//         {selectedProject && (
//           <div className="bg-white rounded-2xl shadow p-6">
//             {loadingReport ? (
//               <div className="p-20 text-center">Loading Report...</div>
//             ) : report ? (
//               <>
//                 {/* Title and Buttons */}
//                 <div className="flex justify-between items-center mb-6">
//                   <h3 className="text-xl font-semibold text-gray-800">
//                     Project Report #{report.project_id}
//                   </h3>

//                   <div className="flex gap-3">
//                     <button
//                       onClick={() => generateExcel(report, selectedProject.project_id)}
//                       className="bg-blue-600 text-white px-5 py-2 rounded-xl font-medium hover:bg-blue-700 text-sm"
//                     >
//                       Export Excel
//                     </button>

//                     <button
//                       onClick={handleBack}
//                       className="bg-gray-700 text-white px-5 py-2 rounded-xl font-medium hover:bg-gray-800 text-sm"
//                     >
//                       ← Back to List
//                     </button>
//                   </div>
//                 </div>

//                 {/* Project Details */}
//                 <div className="grid grid-cols-2 md:grid-cols-3 gap-x-10 gap-y-5 mb-6">
//                   <div>
//                     <p className="text-sm text-gray-500">Project Name</p>
//                     <p className="font-medium">{report.project_name || "—"}</p>
//                   </div>
//                   <div>
//                     <p className="text-sm text-gray-500">Service ID</p>
//                     <p className="font-medium">{report.service || "—"}</p>
//                   </div>
//                   <div>
//                     <p className="text-sm text-gray-500">Project Type</p>
//                     <p className="font-medium">{report.project_type || "—"}</p>
//                   </div>
//                 </div>

//                 {/* Total Hours & Amount - Simple */}
//                 <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 mb-8">
//                   <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-base">
//                     <span>
//                       <strong>Total Hours Worked:</strong> {report.total_working_hours || 0} hrs
//                     </span>
//                     <span>
//                       <strong>Total Amount:</strong> ₹{report.total_amount || 0}
//                     </span>
//                   </div>
//                 </div>

//                 {/* Subtasks Table */}
//                 <h4 className="text-lg font-semibold mb-4">
//                   Subtasks ({report.subtasks?.length || 0})
//                 </h4>

//                 <div className="overflow-x-auto">
//                   <table className="w-full text-sm border">
//                     <thead className="bg-gray-100">
//                       <tr>
//                         <th className="px-4 py-3 text-left">Sr</th>
//                         <th className="px-4 py-3 text-left">Subtask</th>
//                         <th className="px-4 py-3 text-left">Start</th>
//                         <th className="px-4 py-3 text-left">End</th>
//                         <th className="px-4 py-3 text-right">Hours</th>
//                         <th className="px-4 py-3 text-left">Remarks</th>
//                       </tr>
//                     </thead>
//                     <tbody>
//                       {(report.subtasks || []).map((sub, i) => (
//                         <tr key={i} className="border-t hover:bg-gray-50">
//                           <td className="px-4 py-3">{i + 1}</td>
//                           <td className="px-4 py-3">{sub.subtask_name}</td>
//                           <td className="px-4 py-3">{sub.start_time || "-"}</td>
//                           <td className="px-4 py-3">{sub.end_time || "In Progress"}</td>
//                           <td className="px-4 py-3 text-right font-medium">{sub.duration_hours || 0}</td>
//                           <td className="px-4 py-3">{sub.remarks || "—"}</td>
//                         </tr>
//                       ))}
//                     </tbody>
//                   </table>
//                 </div>
//               </>
//             ) : null}
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }

// export default ProjectList;



// import React, { useState, useMemo, useEffect } from "react";
// import axios from "axios";
// import * as XLSX from "xlsx";
// import { saveAs } from "file-saver";

// const BASE_URL = "http://127.0.0.1:8000/api";

// function ProjectList() {
//   const [projects, setProjects] = useState([]);
//   const [selectedProject, setSelectedProject] = useState(null);
//   const [report, setReport] = useState(null);

//   const [loading, setLoading] = useState(false);
//   const [loadingReport, setLoadingReport] = useState(false);
//   const [error, setError] = useState("");

//   const token = localStorage.getItem("token");
//   const authHeader = useMemo(
//     () => ({ headers: { Authorization: `Bearer ${token}` } }),
//     [token]
//   );

//   useEffect(() => {
//     if (token) loadProjects();
//   }, [token]);

//   const loadProjects = async () => {
//     try {
//       setLoading(true);
//       setError("");
//       const res = await axios.get(`${BASE_URL}/client-projects`, authHeader);
//       setProjects(res.data);
//     } catch (err) {
//       console.error(err);
//       if (err.response?.status === 401) {
//         alert("Session expired. Please login again.");
//         localStorage.removeItem("token");
//         window.location.href = "/login";
//       } else {
//         setError("Failed to load your projects");
//       }
//     } finally {
//       setLoading(false);
//     }
//   };

//   const fetchProjectReport = async (project) => {
//     try {
//       setSelectedProject(project);
//       setLoadingReport(true);
//       setError("");
//       setReport(null);

//       const projectId = project.project_id || project.id;

//       const res = await axios.get(
//         `${BASE_URL}/client-projects/${encodeURIComponent(projectId)}/report`,
//         authHeader
//       );

//       setReport(res.data);
//     } catch (err) {
//       console.error(err);
//       setError(err.response?.data?.detail || "Failed to load report");
//       setSelectedProject(null);
//     } finally {
//       setLoadingReport(false);
//     }
//   };

//   const handleBack = () => {
//     setSelectedProject(null);
//     setReport(null);
//     setError("");
//   };

//   const generateExcel = (reportData, projectId) => {
//     if (!reportData) return;

//     const workbook = XLSX.utils.book_new();

//     const summary = [
//       {
//         "Project ID": reportData.project_id || "-",
//         "Service No": reportData.service || "-",
//         "Project Name": reportData.project_name || "-",
//         "Project Type": reportData.project_type || "-",
//         "Total Working Hours": reportData.total_working_hours || 0,
//         "Billed Days": reportData.total_billed_days || 0,
//         "Total Amount (₹)": reportData.total_amount || 0,
//       },
//     ];

//     const subtasks = (reportData.subtasks || []).map((sub, i) => ({
//       "Sr No": i + 1,
//       "Subtask Name": sub.subtask_name || "-",
//       "Start Time": sub.start_time || "-",
//       "End Time": sub.end_time || "In Progress",
//       "Duration (hrs)": sub.duration_hours || 0,
//       "Remarks": sub.remarks || "-",
//     }));

//     XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(summary), "Summary");
//     XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(subtasks), "Subtasks");

//     const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
//     const fileData = new Blob([excelBuffer], {
//       type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
//     });

//     saveAs(fileData, `Project_Report_${projectId}.xlsx`);
//   };

//   return (
//     <div className="min-h-screen p-6 relative z-10 space-y-6">
//       <div className="max-w-7xl mx-auto space-y-6">

//         {/* HEADER */}
//         <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-6 shadow">
//           <div className="flex justify-between items-center">
//             <div>
//               <h2 className="text-2xl font-semibold">Project Reports and Lists</h2>
//               <p className="text-sm opacity-90 mt-1">
//                 View all client projects and detailed execution reports
//               </p>
//             </div>
//           </div>
//         </div>

//         {error && (
//           <div className="bg-red-100 border border-red-300 text-red-700 px-5 py-4 rounded-2xl">
//             {error}
//           </div>
//         )}

//         {/* PROJECT LIST */}
//         {!selectedProject && (
//           <div className="bg-white rounded-2xl shadow overflow-hidden">
//             <div className="px-6 py-5 border-b bg-blue-50 flex justify-between items-center">
//               <div>
//                 <h3 className="text-xl font-semibold text-gray-800">All Projects</h3>
//                 <p className="text-sm text-gray-500 mt-1">
//                   Click any project to view detailed report
//                 </p>
//               </div>
//               <div className="text-sm text-gray-500">Total: {projects.length}</div>
//             </div>

//             {loading ? (
//               <div className="p-20 text-center">Loading Projects...</div>
//             ) : (
//               <div className="overflow-x-auto">
//                 <table className="w-full text-sm">
//                   <thead className="bg-blue-50">
//                     <tr>
//                       <th className="px-6 py-4 text-left font-medium">#</th>
//                       <th className="px-6 py-4 text-left font-medium">Actions</th>
//                       <th className="px-6 py-4 text-left font-medium">Project ID</th>
//                       <th className="px-6 py-4 text-left font-medium">Service</th>
//                       <th className="px-6 py-4 text-left font-medium">Type</th>
//                       <th className="px-6 py-4 text-left font-medium">Location</th>
//                       <th className="px-6 py-4 text-left font-medium">Deadline</th>
//                     </tr>
//                   </thead>

//                   <tbody className="divide-y divide-gray-100">
//                     {projects.map((project, index) => (
//                       <tr key={project.project_id} className="hover:bg-blue-50/50 transition-colors">
//                         <td className="px-6 py-4 font-medium text-gray-700">{index + 1}</td>
//                         <td className="px-6 py-4">
//                           <button
//                             onClick={() => fetchProjectReport(project)}
//                             className="px-5 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
//                           >
//                             Open Report
//                           </button>
//                         </td>
//                         <td className="px-6 py-4 font-semibold text-blue-700">{project.project_id}</td>
//                         <td className="px-6 py-4">{project.service || "—"}</td>
//                         <td className="px-6 py-4">{project.project_type || "—"}</td>
//                         <td className="px-6 py-4">
//                           {project.city || ""}, {project.state || ""}
//                         </td>
//                         <td className="px-6 py-4 text-gray-600">
//                           {project.deadline ? new Date(project.deadline).toLocaleDateString("en-IN") : "—"}
//                         </td>
//                       </tr>
//                     ))}
//                   </tbody>
//                 </table>
//               </div>
//             )}
//           </div>
//         )}

//         {/* REPORT VIEW - Clean & Compact */}
//         {selectedProject && (
//           <div className="bg-white rounded-2xl shadow p-6">
//             {loadingReport ? (
//               <div className="p-20 text-center">Loading Report...</div>
//             ) : report ? (
//               <>
//                 {/* Title and Buttons */}
//                 <div className="flex justify-between items-center mb-6">
//                   <h3 className="text-xl font-semibold text-gray-800">
//                     Project Report #{report.project_id}
//                   </h3>

//                   <div className="flex gap-3">
//                     <button
//                       onClick={() => generateExcel(report, selectedProject.project_id)}
//                       className="bg-blue-600 text-white px-5 py-2 rounded-xl font-medium hover:bg-blue-700 text-sm"
//                     >
//                       Export Excel
//                     </button>

//                     <button
//                       onClick={handleBack}
//                       className="bg-gray-700 text-white px-5 py-2 rounded-xl font-medium hover:bg-gray-800 text-sm"
//                     >
//                       ← Back to List
//                     </button>
//                   </div>
//                 </div>

//                 {/* Project Details */}
//                 <div className="grid grid-cols-2 md:grid-cols-3 gap-x-10 gap-y-5 mb-6">
//                   <div>
//                     <p className="text-sm text-gray-500">Project Name</p>
//                     <p className="font-medium">{report.project_name || "—"}</p>
//                   </div>
//                   <div>
//                     <p className="text-sm text-gray-500">Service ID</p>
//                     <p className="font-medium">{report.service || "—"}</p>
//                   </div>
//                   <div>
//                     <p className="text-sm text-gray-500">Project Type</p>
//                     <p className="font-medium">{report.project_type || "—"}</p>
//                   </div>
//                 </div>

//                 {/* Total Hours & Amount - Simple */}
//                 <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 mb-8">
//                   <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-base">
//                     <span>
//                       <strong>Total Hours Worked:</strong> {report.total_working_hours || 0} hrs
//                     </span>
//                     <span>
//                       <strong>Total Amount:</strong> ₹{report.total_amount || 0}
//                     </span>
//                   </div>
//                 </div>

//                 {/* Subtasks Table */}
//                 <h4 className="text-lg font-semibold mb-4">
//                   Subtasks ({report.subtasks?.length || 0})
//                 </h4>

//                 <div className="overflow-x-auto">
//                   <table className="w-full text-sm border">
//                     <thead className="bg-gray-100">
//                       <tr>
//                         <th className="px-4 py-3 text-left">Sr</th>
//                         <th className="px-4 py-3 text-left">Subtask</th>
//                         <th className="px-4 py-3 text-left">Start</th>
//                         <th className="px-4 py-3 text-left">End</th>
//                         <th className="px-4 py-3 text-right">Hours</th>
//                         <th className="px-4 py-3 text-left">Remarks</th>
//                       </tr>
//                     </thead>
//                     <tbody>
//                       {(report.subtasks || []).map((sub, i) => (
//                         <tr key={i} className="border-t hover:bg-gray-50">
//                           <td className="px-4 py-3">{i + 1}</td>
//                           <td className="px-4 py-3">{sub.subtask_name}</td>
//                           <td className="px-4 py-3">{sub.start_time || "-"}</td>
//                           <td className="px-4 py-3">{sub.end_time || "In Progress"}</td>
//                           <td className="px-4 py-3 text-right font-medium">{sub.duration_hours || 0}</td>
//                           <td className="px-4 py-3">{sub.remarks || "—"}</td>
//                         </tr>
//                       ))}
//                     </tbody>
//                   </table>
//                 </div>
//               </>
//             ) : null}
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }

// export default ProjectList;



import React, { useState, useMemo, useEffect } from "react";
import axios from "axios";
import AdminTag from "../components/AdminTag";
import ProjectStatusBadge from "../components/ProjectStatusBadge";
import { DocumentsButton } from "../components/DocumentsModal";

const BASE_URL = "/api";

const showDate = (d) => (d ? new Date(d + (String(d).length === 10 ? "T00:00:00" : "")).toLocaleDateString("en-IN") : "—");

/*
  The customer's projects and reports.
  The report shows only the subtasks and remarks (no times, rates or amounts).
  The customer can move a project's deadline later; it applies at once and
  Tionix sees the new date with the old one.
*/
function ProjectList() {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [report, setReport] = useState(null);

  const [loading, setLoading] = useState(false);
  const [loadingReport, setLoadingReport] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // deadline extension: which project is open and the date chosen
  const [extending, setExtending] = useState(null);
  const [newDate, setNewDate] = useState("");
  const [saving, setSaving] = useState(false);

  const token = localStorage.getItem("token");
  const authHeader = useMemo(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token]
  );

  useEffect(() => {
    if (token) loadProjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const loadProjects = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await axios.get(`${BASE_URL}/client-projects`, authHeader);
      setProjects(res.data);
    } catch (err) {
      console.error(err);
      if (err.response?.status === 401) {
        alert("Session expired. Please login again.");
        localStorage.removeItem("token");
        window.location.href = "/login";
      } else {
        setError("Failed to load your projects");
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchProjectReport = async (project) => {
    try {
      setSelectedProject(project);
      setLoadingReport(true);
      setError("");
      setNotice("");
      setReport(null);

      const projectId = project.project_id || project.id;

      const res = await axios.get(
        `${BASE_URL}/client-projects/${encodeURIComponent(projectId)}/report`,
        authHeader
      );

      setReport(res.data);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || "Failed to load report");
      setSelectedProject(null);
    } finally {
      setLoadingReport(false);
    }
  };

  const handleBack = () => {
    setSelectedProject(null);
    setReport(null);
    setError("");
  };

  const openExtend = (project) => {
    setExtending(project.project_id);
    setNewDate("");
    setError("");
    setNotice("");
  };

  const saveExtend = async (project) => {
    if (!newDate) {
      setError("Please choose the new deadline");
      return;
    }
    try {
      setSaving(true);
      setError("");
      await axios.post(
        `${BASE_URL}/client-projects/${encodeURIComponent(project.project_id)}/extend-deadline`,
        { deadline: newDate },
        authHeader
      );
      setExtending(null);
      setNotice(`Deadline of project ${project.project_id} extended to ${showDate(newDate)}. Tionix has been shown the new date.`);
      loadProjects();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not extend the deadline");
    } finally {
      setSaving(false);
    }
  };

  // earliest date the customer may pick: the day after the current deadline (and not in the past)
  const minDate = (project) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let d = today;
    if (project.deadline) {
      const next = new Date(project.deadline + "T00:00:00");
      next.setDate(next.getDate() + 1);
      if (next > d) d = next;
    }
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };

  return (
    <div className="min-h-full p-1 sm:p-4 lg:p-6 relative z-10 space-y-6">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* HEADER */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-4 sm:p-6 shadow">
          <div className="flex flex-wrap gap-3 justify-between items-center">
            <div>
              <h2 className="text-2xl font-semibold">Project Reports and Lists</h2>
              <p className="text-sm opacity-90 mt-1">
                View your projects, their reports, and give more time when needed
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-300 text-red-700 px-5 py-4 rounded-2xl">
            {error}
          </div>
        )}
        {notice && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-5 py-4 rounded-2xl">
            {notice}
          </div>
        )}

        {/* PROJECT LIST */}
        {!selectedProject && (
          <div className="bg-white rounded-2xl shadow overflow-hidden">
            <div className="px-6 py-5 border-b bg-blue-50 flex flex-wrap gap-3 justify-between items-center">
              <div>
                <h3 className="text-xl font-semibold text-gray-800">All Projects</h3>
                <p className="text-sm text-gray-500 mt-1">
                  Click any project to view detailed report
                </p>
              </div>
              <div className="text-sm text-gray-500">Total: {projects.length}</div>
            </div>

            {loading ? (
              <div className="p-20 text-center">Loading Projects...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-blue-50">
                    <tr>
                      <th className="px-6 py-4 text-left font-medium">#</th>
                      <th className="px-6 py-4 text-left font-medium">Actions</th>
                      <th className="px-6 py-4 text-left font-medium">Project Title</th>
                      <th className="px-6 py-4 text-left font-medium">Service</th>
                      <th className="px-6 py-4 text-left font-medium">Type</th>
                      <th className="px-6 py-4 text-left font-medium">Location</th>
                      <th className="px-6 py-4 text-left font-medium">Deadline</th>
                      <th className="px-6 py-4 text-left font-medium">Remarks</th>
                      <th className="px-6 py-4 text-left font-medium">Documents</th>
                      <th className="px-6 py-4 text-left font-medium">Status</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {projects.map((project, index) => (
                      <tr key={project.project_id} className="hover:bg-blue-50/50 transition-colors align-top">
                        <td className="px-6 py-4 font-medium text-gray-700">{index + 1}</td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => fetchProjectReport(project)}
                            className="px-5 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
                          >
                            Open Report
                          </button>
                        </td>
                        <td className="px-6 py-4 font-semibold text-blue-700">
                          {project.project_id}
                          {project.created_by_admin && <AdminTag className="ml-2" />}
                        </td>
                        <td className="px-6 py-4">{project.service || "—"}</td>
                        <td className="px-6 py-4">{project.project_type || "—"}</td>
                        <td className="px-6 py-4">
                          {project.city || ""}, {project.state || ""}
                        </td>
                        <td className="px-6 py-4 text-gray-600 min-w-[220px]">
                          <div>{showDate(project.deadline)}</div>
                          {project.on_hold && (
                            <div className="mt-1 rounded-lg bg-red-50 border border-red-200 px-2 py-1 text-xs text-red-700" data-testid="customer-on-hold">
                              <span className="font-semibold">On hold: deadline passed.</span> Work continues once you set a new deadline.
                            </div>
                          )}
                          {project.deadline_was && (
                            <div className="text-xs font-semibold text-amber-700">
                              Extended (was {showDate(project.deadline_was)})
                            </div>
                          )}
                          {!project.is_completed && (
                            extending === project.project_id ? (
                              <div className="mt-2 flex flex-wrap items-center gap-2">
                                <input
                                  type="date"
                                  min={minDate(project)}
                                  value={newDate}
                                  onChange={(e) => setNewDate(e.target.value)}
                                  className="border border-gray-300 rounded-lg px-2 py-1 text-sm"
                                />
                                <button
                                  onClick={() => saveExtend(project)}
                                  disabled={saving}
                                  className="px-3 py-1 text-xs font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                                >
                                  {saving ? "Saving..." : "Save"}
                                </button>
                                <button
                                  onClick={() => setExtending(null)}
                                  className="px-3 py-1 text-xs font-medium rounded-lg border border-gray-300 text-gray-600"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => openExtend(project)}
                                className={project.on_hold
                                  ? "mt-2 px-3 py-1 text-xs font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700"
                                  : "mt-2 px-3 py-1 text-xs font-medium rounded-lg border border-blue-300 text-blue-700 hover:bg-blue-50"}
                              >
                                {project.on_hold ? "Set a new deadline" : "Extend deadline"}
                              </button>
                            )
                          )}
                        </td>
                        {/* engineer's remarks and files appear after Tionix and the Super Admin approve the work */}
                        <td className="px-4 py-4 text-gray-700 min-w-[180px] max-w-[240px]">
                          {(project.engineer_remarks || []).length > 0 ? (
                            <ul className="space-y-1">
                              {project.engineer_remarks.map((rm, i) => (
                                <li key={i} className="text-sm leading-snug">{rm}</li>
                              ))}
                            </ul>
                          ) : (
                            <span className="text-xs text-gray-400">
                              {project.is_completed ? "—" : "Available after approval"}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <DocumentsButton docs={project.documents || []} title={`Documents · ${project.project_id}`}
                            emptyText={project.is_completed ? "No documents" : "Available after approval"} />
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          {project.on_hold
                            ? <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">On hold</span>
                            : <ProjectStatusBadge status={project.status} />}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* REPORT VIEW: subtasks and remarks only */}
        {selectedProject && (
          <div className="bg-white rounded-2xl shadow p-6">
            {loadingReport ? (
              <div className="p-20 text-center">Loading Report...</div>
            ) : report ? (
              <>
                <div className="flex flex-wrap gap-3 justify-between items-center mb-6">
                  <h3 className="text-xl font-semibold text-gray-800">
                    Project Report: {report.project_id}
                  </h3>
                  <button
                    onClick={handleBack}
                    className="bg-gray-700 text-white px-5 py-2 rounded-xl font-medium hover:bg-gray-800 text-sm"
                  >
                    ← Back to List
                  </button>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 sm:gap-x-10 gap-y-5 mb-6">
                  <div>
                    <p className="text-sm text-gray-500">Project Title</p>
                    <p className="font-medium">{report.project_name || "—"}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Service ID</p>
                    <p className="font-medium">{report.service || "—"}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Project Type</p>
                    <p className="font-medium">{report.project_type || "—"}</p>
                  </div>
                </div>

                {!report.is_assigned ? (
                  <div className="bg-amber-50 border border-amber-200 text-amber-700 px-5 py-4 rounded-xl mb-6">
                    {report.message || "This project has not been assigned to any engineer yet."}
                  </div>
                ) : (
                  <div className="bg-gray-50 border border-gray-200 rounded-xl px-5 py-4 mb-8">
                    <span className="text-gray-500">Assigned Engineer: </span>
                    <span className="font-medium text-green-600">{report.assigned_to_engineer}</span>
                  </div>
                )}

                <h4 className="text-lg font-semibold mb-4">
                  Subtasks ({report.subtasks?.length || 0})
                </h4>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm border">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="px-4 py-3 text-left w-16">Sr</th>
                        <th className="px-4 py-3 text-left">Subtask</th>
                        <th className="px-4 py-3 text-left">Remarks</th>
                        <th className="px-4 py-3 text-left w-64">Documents</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        const rows = report.subtasks || [];
                        // one Documents cell for all subtasks of the same engineer's task
                        const span = rows.map((sub, i) => {
                          if (i > 0 && rows[i - 1].task_id === sub.task_id) return 0;
                          let n = 1;
                          while (i + n < rows.length && rows[i + n].task_id === sub.task_id) n++;
                          return n;
                        });
                        return rows.map((sub, i) => {
                          const work = (report.task_work || {})[String(sub.task_id)];
                          return (
                            <tr key={i} className="border-t hover:bg-gray-50 align-top">
                              <td className="px-4 py-3">{i + 1}</td>
                              <td className="px-4 py-3">{sub.subtask_name}</td>
                              <td className="px-4 py-3">{sub.remarks || (sub.done ? "—" : "In progress")}</td>
                              {span[i] > 0 && (
                                <td rowSpan={span[i]} className="px-4 py-3 border-l bg-white">
                                  {work ? (
                                    <div className="space-y-2">
                                      <DocumentsButton docs={work.documents} title={`Documents · ${report.project_id}`}
                                        emptyText="No documents" />
                                      {work.remark && (
                                        <p className="text-xs text-gray-600">
                                          <span className="font-semibold text-gray-700">Engineer remark:</span> {work.remark}
                                        </p>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-xs text-gray-400">Available after approval</span>
                                  )}
                                </td>
                              )}
                            </tr>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>

              </>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}

export default ProjectList;
