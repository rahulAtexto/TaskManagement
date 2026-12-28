// import { useState, useEffect, useMemo, useRef, useCallback } from "react";
// import axios from "axios";
// import { usePopup } from "../utils/PopupContext";
// import { useNavigate } from "react-router-dom";
// import EditorJS from "@editorjs/editorjs";
// import Header from "@editorjs/header";
// import List from "@editorjs/list";
// import Paragraph from "@editorjs/paragraph";
// import { Upload, X } from "lucide-react";

// const BASE_URL = "/api";

// function TaskAssign() {
//   const { showPopup } = usePopup();
//   const navigate = useNavigate();
//   const dropdownRef = useRef(null);
//   const editorRef = useRef(null);
//   const holderRef = useRef(null);

//   const [projects, setProjects] = useState([]);
//   const [unassignedProjects, setUnassignedProjects] = useState([]);
//   const [selectedProjectId, setSelectedProjectId] = useState("");
//   const [project, setProject] = useState(null);
//   const [engineers, setEngineers] = useState([]);
//   const [clients, setClients] = useState([]);
//   const [selectedEngineerId, setSelectedEngineerId] = useState("");
//   const [selectedEngineerName, setSelectedEngineerName] = useState("");
//   const [rate, setRate] = useState("");
//   const [returnMode, setReturnMode] = useState("");
//   const [returnAddress, setReturnAddress] = useState("");
//   const [returnContact, setReturnContact] = useState("");
//   const [returnMobile, setReturnMobile] = useState("");
//   const [returnEmail, setReturnEmail] = useState("");
//   const [assignMessage, setAssignMessage] = useState("");
//   const [loading, setLoading] = useState(false);
//   const [permissions, setPermissions] = useState([]);
//   const [subtasks, setSubtasks] = useState([]);
//   const [selectedSubtasks, setSelectedSubtasks] = useState([]);
//   const [isAlreadyAssigned, setIsAlreadyAssigned] = useState(false);
//   const [checkingAssignment, setCheckingAssignment] = useState(false);
//   const [isDropdownOpen, setIsDropdownOpen] = useState(false);

//   // Editor & Files
//   const [additionalNotes, setAdditionalNotes] = useState("");
//   const [additionalAttachments, setAdditionalAttachments] = useState([]);
//   const [filePreview, setFilePreview] = useState([]);

//   const token = localStorage.getItem("token");
//   const authHeader = { headers: { Authorization: `Bearer ${token}` } };

//   // ==================== EDITOR FUNCTIONS ====================
//   const safeDestroyEditor = async () => {
//     if (!editorRef.current) return;
//     try {
//       if (typeof editorRef.current.destroy === "function") {
//         await editorRef.current.destroy();
//       }
//     } catch (err) {
//       console.warn("Editor cleanup warning:", err);
//     } finally {
//       editorRef.current = null;
//     }
//   };

//   const initializeEditor = useCallback(async () => {
//     if (!holderRef.current || !project || isAlreadyAssigned) return;

//     await safeDestroyEditor();

//     try {
//       const editorInstance = new EditorJS({
//         holder: holderRef.current,
//         autofocus: false,
//         placeholder: "Write additional instructions, special requirements, or notes here...",
//         tools: {
//           header: Header,
//           list: List,
//           paragraph: Paragraph,
//         },
//         async onChange(api) {
//           try {
//             const data = await api.saver.save();
//             setAdditionalNotes(JSON.stringify(data));
//           } catch (e) {
//             console.warn("Editor save warning:", e);
//           }
//         },
//       });
//       editorRef.current = editorInstance;
//     } catch (err) {
//       console.error("Failed to initialize EditorJS:", err);
//     }
//   }, [project, isAlreadyAssigned]);

//   useEffect(() => {
//     const timer = setTimeout(initializeEditor, 200);
//     return () => {
//       clearTimeout(timer);
//       safeDestroyEditor();
//     };
//   }, [initializeEditor]);

//   const getDescriptionText = (desc) => {
//     if (!desc) return "No description provided.";
//     let text = desc;
//     if (typeof desc === "string" && desc.trim().startsWith("{")) {
//       try {
//         const parsed = JSON.parse(desc);
//         if (parsed.blocks) {
//           text = parsed.blocks.map(b => b.data?.text || "").join("\n\n");
//         }
//       } catch (e) {}
//     }
//     return text.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim() || "No description provided.";
//   };

//   const openFile = (fullPath) => {
//     if (!fullPath) {
//       alert("No file available");
//       return;
//     }
//     const filename = fullPath.split(/[/\\]/).pop();
//     const encodedFilename = encodeURIComponent(filename);
//     window.open(`/Documents/${encodedFilename}`, "_blank");
//   };

//   // ==================== LOAD PROJECTS ====================
//   useEffect(() => {
//     if (!token) return;

//     const loadData = async () => {
//       try {
//         const projRes = await axios.get(`${BASE_URL}/projects`, authHeader);
//         const allProjects = projRes.data || [];

//         const checked = await Promise.all(
//           allProjects.map(async (p) => {
//             try {
//               const encodedId = encodeURIComponent(p.project_id);
//               const statusRes = await axios.get(
//                 `${BASE_URL}/projects/${encodedId}/assignment-status`,
//                 authHeader
//               );
//               return { ...p, isAssigned: statusRes.data.is_assigned === true };
//             } catch {
//               return { ...p, isAssigned: false };
//             }
//           })
//         );

//         setProjects(allProjects);
//         setUnassignedProjects(checked.filter(p => !p.isAssigned));
//       } catch (err) {
//         console.error(err);
//       }
//     };

//     loadData();
//   }, [token]);

//   // Load Engineers, Clients, Permissions
//   useEffect(() => {
//     if (!token) return;

//     axios.get(`${BASE_URL}/users`, authHeader)
//       .then(res => setEngineers(res.data.filter(u => u.user_type === "engineer" && u.is_active)))
//       .catch(console.error);

//     axios.get(`${BASE_URL}/clients`, authHeader)
//       .then(res => setClients(res.data || []))
//       .catch(console.error);

//     axios.get(`${BASE_URL}/me`, authHeader)
//       .then(res => setPermissions(res.data.permissions || []))
//       .catch(console.error);
//   }, [token]);

//   const canAssignTask = permissions.includes("task_assign");

//   // Load Selected Project
//   useEffect(() => {
//     if (!selectedProjectId || !token) {
//       setProject(null);
//       setIsAlreadyAssigned(false);
//       return;
//     }

//     const encodedId = encodeURIComponent(selectedProjectId);
//     setCheckingAssignment(true);

//     Promise.all([
//       axios.get(`${BASE_URL}/projects/${encodedId}`, authHeader),
//       axios.get(`${BASE_URL}/projects/${encodedId}/assignment-status`, authHeader)
//     ])
//       .then(([projectRes, statusRes]) => {
//         setProject(projectRes.data);
//         setIsAlreadyAssigned(statusRes.data.is_assigned === true);
//       })
//       .catch(console.error)
//       .finally(() => setCheckingAssignment(false));
//   }, [selectedProjectId, token]);

//   const derivedTestType = useMemo(() => {
//     if (!project?.project_type) return "ReTest";
//     const t = project.project_type.toString().trim().toLowerCase();
//     if (t === "test" || t.includes("field") || t.includes("ft")) return "Field Test";
//     if (t.includes("other")) return "Other";
//     return "ReTest";
//   }, [project?.project_type]);

//   // ==================== LOAD SUBTASKS WITH CATEGORY ====================
//   useEffect(() => {
//     if (!project) return;

//     axios.get(`${BASE_URL}/subtasks`, authHeader)
//       .then(res => {
//         const filtered = res.data.filter(s => 
//           s.test_type?.trim() === derivedTestType && !s.deleted
//         );
//         setSubtasks(filtered);
//         setSelectedSubtasks([]);
//       })
//       .catch(err => {
//         console.error(err);
//         setSubtasks([]);
//       });
//   }, [project, derivedTestType]);

//   // Group subtasks by category
//   const groupedSubtasks = useMemo(() => {
//     const groups = {};
//     subtasks.forEach(s => {
//       const cat = s.category || "Uncategorized";
//       if (!groups[cat]) groups[cat] = [];
//       groups[cat].push(s);
//     });
//     return Object.entries(groups);
//   }, [subtasks]);

//   const clientName = useMemo(() => {
//     if (!project?.client_id) return "-";
//     const client = clients.find(c =>
//       String(c.client_id) === String(project.client_id) || String(c.id) === String(project.client_id)
//     );
//     return client?.client_name || client?.name || "-";
//   }, [project?.client_id, clients]);

//   const parsedAttachments = useMemo(() => {
//     if (!project?.attachments) return [];
//     const paths = typeof project.attachments === "string"
//       ? project.attachments.split(",").map(p => p.trim()).filter(Boolean)
//       : [];
//     return paths.map(path => ({
//       originalPath: path,
//       filename: path.split(/[/\\]/).pop() || "Attachment"
//     }));
//   }, [project?.attachments]);

//   // ==================== HANDLERS ====================
//   const handleFileChange = (e) => {
//     const selectedFiles = Array.from(e.target.files);
//     setAdditionalAttachments(prev => [...prev, ...selectedFiles]);
//     const newPreviews = selectedFiles.map(file => ({
//       name: file.name,
//       size: (file.size / 1024).toFixed(1) + " KB"
//     }));
//     setFilePreview(prev => [...prev, ...newPreviews]);
//   };

//   const removeFile = (index) => {
//     setAdditionalAttachments(prev => prev.filter((_, i) => i !== index));
//     setFilePreview(prev => prev.filter((_, i) => i !== index));
//   };

//   const toggleSubtask = (name) => {
//     setSelectedSubtasks(prev =>
//       prev.includes(name) ? prev.filter(s => s !== name) : [...prev, name]
//     );
//   };

//   const handleSelectAll = () => {
//     const allNames = subtasks.map(s => s.subtask_name);
//     setSelectedSubtasks(prev =>
//       prev.length === allNames.length ? [] : allNames
//     );
//   };

//   const handleProjectSelect = (id) => {
//     setSelectedProjectId(id);
//     setIsDropdownOpen(false);
//   };

//   const selectedProjectForDropdown = unassignedProjects.find(
//     p => String(p.project_id) === selectedProjectId
//   );

//   const handleAssign = async (e) => {
//     e.preventDefault();
//     if (!canAssignTask || !selectedEngineerId || !returnMode || selectedSubtasks.length === 0) {
//       alert("Please fill all required fields");
//       return;
//     }

//     setLoading(true);
//     setAssignMessage("");

//     const payload = new FormData();
//     payload.append("project_id", project?.project_id || "");
//     payload.append("engineer_id", parseInt(selectedEngineerId));
//     payload.append("engineer_name", selectedEngineerName || "");
//     payload.append("test_rate", rate ? parseFloat(rate) : 0);
//     payload.append("return_mode", returnMode);
//     payload.append("return_address", returnAddress || "");
//     payload.append("return_contact", returnContact || "");
//     payload.append("return_mobile", returnMobile || "");
//     payload.append("return_email", returnEmail || "");
//     payload.append("test_type", derivedTestType);
//     payload.append("additional_notes", additionalNotes || "");
//     payload.append("subtasks", JSON.stringify(selectedSubtasks));
//     additionalAttachments.forEach(file => payload.append("additional_attachments", file));

//     try {
//       await axios.post(`${BASE_URL}/assign`, payload, {
//         headers: {
//           Authorization: `Bearer ${token}`,
//           "Content-Type": "multipart/form-data"
//         }
//       });

//       showPopup("Task assigned successfully!", "success");

//       // Reset form
//       setSelectedSubtasks([]);
//       setReturnMode("");
//       setReturnAddress("");
//       setReturnContact("");
//       setReturnMobile("");
//       setReturnEmail("");
//       setRate("");
//       setSelectedEngineerId("");
//       setSelectedEngineerName("");
//       setAdditionalNotes("");
//       setAdditionalAttachments([]);
//       setFilePreview([]);

//       await safeDestroyEditor();
//       setTimeout(() => navigate("/dashboard"), 1500);
//     } catch (err) {
//       const msg = err.response?.data?.detail || "Failed to assign task";
//       setAssignMessage(`❌ ${msg}`);
//       showPopup(msg, "error");
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
// <div className="min-h-screen p-6 relative z-10">
//       <div className="max-w-6xl mx-auto space-y-6">

//         {/* Header */}
//         <div className="bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-2xl p-8 shadow-lg">
//           <h2 className="text-3xl font-semibold">Assign Task</h2>
//           <p className="text-sm opacity-90 mt-2">Assign engineers and subtasks efficiently</p>
//         </div>

//         {assignMessage && (
//           <div className="p-4 rounded-2xl text-sm bg-red-50 text-red-700 border border-red-200">
//             {assignMessage}
//           </div>
//         )}

//         {/* Project Selection */}
//         <div className="bg-white p-6 rounded-2xl shadow">
//           <label className="text-sm font-medium text-gray-700 mb-3 block">
//             Select Project <span className="text-red-500">*</span>
//           </label>
//           <div className="relative" ref={dropdownRef}>
//             <button
//               onClick={() => setIsDropdownOpen(!isDropdownOpen)}
//               disabled={loading || checkingAssignment}
//               className="w-full px-4 py-3.5 text-left bg-white border-2 rounded-xl flex items-center justify-between"
//             >
//               <span className="truncate">
//                 {selectedProjectForDropdown
//                   ? `#${selectedProjectForDropdown.project_id} — ${selectedProjectForDropdown.project_type}`
//                   : "Select Project"}
//               </span>
//               <span className={`text-xl transition-transform ${isDropdownOpen ? "rotate-180" : ""}`}>▼</span>
//             </button>

//             {isDropdownOpen && (
//               <div className="absolute left-0 right-0 mt-2 bg-white border border-gray-300 rounded-xl shadow-xl max-h-80 overflow-auto z-50 py-1">
//                 {unassignedProjects.length === 0 ? (
//                   <div className="px-4 py-6 text-center text-gray-500">
//                     No unassigned projects available
//                   </div>
//                 ) : (
//                   unassignedProjects.map((p) => {
//                     const isCompleted = p.is_completed || !!p.end_time;
//                     return (
//                       <div
//                         key={p.id}
//                         onClick={() => handleProjectSelect(String(p.project_id))}
//                         className={`px-4 py-3 hover:bg-gray-100 cursor-pointer flex items-center ${isCompleted ? "text-red-600" : "text-gray-800"}`}
//                       >
//                         #{p.project_id} — {p.project_type}
//                         {isCompleted && <span className="ml-auto text-xs font-medium">(Completed)</span>}
//                       </div>
//                     );
//                   })
//                 )}
//               </div>
//             )}
//           </div>
//         </div>

//         {/* Project Details */}
//         {project && (
//           <div className="bg-white p-6 rounded-2xl shadow">
//             {/* Project info grid, description, attachments - unchanged */}
//             <h3 className="text-lg font-semibold text-gray-700 mb-5">Project Details</h3>
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm mb-8">
//               {[
//                 ["Service", project.service || "-"],
//                 ["Project ID", project.project_id],
//                 ["Project Type", project.project_type],
//                 ["Client Name", clientName],
//                 ["Country", project.country || "-"],
//                 ["State", project.state || "-"],
//                 ["City", project.city || "-"],
//                 ["Address", project.address || "-"],
//                 ["Pickup Type", project.pickup_type || "-"],
//                 ["Contact Person", project.contact_person || "-"],
//                 ["Phone", project.phone || "-"],
//                 ["No. of Days", project.no_of_days || "-"],
//               ].map(([label, value], i) => (
//                 <div key={i} className="bg-gray-50 p-3 rounded-lg border">
//                   <p className="text-gray-500 text-xs">{label}</p>
//                   <p className="font-medium">{value}</p>
//                 </div>
//               ))}
//             </div>

//             {/* Description & Attachments (same as before) */}
//             <div className="space-y-8">
//               {project.project_type?.toLowerCase() !== "other" && project.description && (
//                 <div>
//                   <p className="text-gray-500 text-xs mb-2 font-medium">Description</p>
//                   <div className="bg-gray-50 p-5 rounded-xl border text-sm leading-relaxed whitespace-pre-wrap">
//                     {getDescriptionText(project.description)}
//                   </div>
//                 </div>
//               )}
//               {(project.project_type?.toLowerCase() === "other" || project.other_description) && (
//                 <div>
//                   <p className="text-gray-500 text-xs mb-2 font-medium">
//                     {project.project_type?.toLowerCase() === "other" ? "Other Description" : "Additional Description"}
//                   </p>
//                   <div className="bg-gray-50 p-5 rounded-xl border text-sm leading-relaxed whitespace-pre-wrap">
//                     {getDescriptionText(project.other_description || project.description)}
//                   </div>
//                 </div>
//               )}
//             </div>

//             {parsedAttachments.length > 0 && (
//               <div className="mt-8">
//                 <p className="text-gray-500 text-xs mb-3 font-medium">Attachments</p>
//                 <div className="flex flex-wrap gap-3">
//                   {parsedAttachments.map((att, i) => (
//                     <button
//                       key={i}
//                       onClick={() => openFile(att.originalPath)}
//                       className="flex items-center gap-2 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 px-5 py-2.5 rounded-xl text-sm transition-all"
//                     >
//                       📎 {att.filename}
//                     </button>
//                   ))}
//                 </div>
//               </div>
//             )}
//           </div>
//         )}

//         {/* Already Assigned Warning */}
//         {project && isAlreadyAssigned && (
//           <div className="bg-yellow-50 border border-yellow-300 text-yellow-800 p-5 rounded-2xl flex gap-4 shadow">
//             <span className="text-3xl">⚠️</span>
//             <div>
//               <p className="font-semibold">Already Assigned</p>
//               <p className="text-sm">This project has already been assigned to an engineer.</p>
//             </div>
//           </div>
//         )}

//         {/* Main Assign Form */}
//         {project && !isAlreadyAssigned && (
//           <div className="grid md:grid-cols-2 gap-6">

//             {/* Engineer & Return Details (unchanged) */}
//             <div className="bg-white p-6 rounded-2xl shadow space-y-4">
//               <h3 className="font-semibold text-gray-700">Engineer Assignment</h3>
//               <select
//                 value={selectedEngineerId}
//                 onChange={(e) => {
//                   const val = e.target.value;
//                   setSelectedEngineerId(val);
//                   const eng = engineers.find(en => String(en.id) === val);
//                   if (eng) {
//                     setSelectedEngineerName(eng.name);
//                     setRate(derivedTestType === "Field Test" ? (eng.ft_test_rate_per_day || 0) : (eng.retest_rate_per_day || 0));
//                   }
//                 }}
//                 className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:border-blue-500"
//               >
//                 <option value="">Select Engineer</option>
//                 {engineers.map(eng => (
//                   <option key={eng.id} value={eng.id}>{eng.name}</option>
//                 ))}
//               </select>
//               <input
//   value={rate ? `${rate} / per day` : ""}
//   readOnly
//   className="w-full px-4 py-3 bg-gray-100 border border-gray-300 rounded-xl"
// />
//             </div>

//             <div className="bg-white p-6 rounded-2xl shadow space-y-4">
//               <h3 className="font-semibold text-gray-700">Return Details</h3>
//               <select value={returnMode} onChange={e => setReturnMode(e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-xl">
//                 <option value="">Return Mode</option>
//                 <option value="By Hand">By Hand</option>
//                 <option value="Courier">Courier</option>
//               </select>
//               <input placeholder="Address" value={returnAddress} onChange={e => setReturnAddress(e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-xl" />
//               <input placeholder="Contact" value={returnContact} onChange={e => setReturnContact(e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-xl" />
//               <input placeholder="Mobile" value={returnMobile} onChange={e => setReturnMobile(e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-xl" />
//               <input placeholder="Email" value={returnEmail} onChange={e => setReturnEmail(e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-xl" />
//             </div>

//             {/* Subtasks with Category - NEW DESIGN */}
//             <div className="md:col-span-2 bg-white p-6 rounded-2xl shadow">
//               <div className="flex justify-between items-center mb-4">
//                 <h3 className="font-semibold text-gray-700">Subtask Assignment</h3>
//                 <button onClick={handleSelectAll} className="text-blue-600 text-sm hover:underline">
//                   {selectedSubtasks.length === subtasks.length ? "Unselect All" : "Select All"}
//                 </button>
//               </div>

//               <span className="text-sm text-gray-600 block mb-4">{derivedTestType}</span>

//               {groupedSubtasks.length > 0 ? (
//                 <div className="space-y-8">
//                   {groupedSubtasks.map(([category, items]) => (
//                     <div key={category}>
//                       <h4 className="font-medium text-gray-700 mb-3 border-b pb-2 capitalize">
//                         {category}
//                       </h4>
//                       <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
//                         {items.map(s => (
//                           <label
//                             key={s.id}
//                             className={`p-4 rounded-xl border cursor-pointer transition-all flex items-center gap-2
//                               ${selectedSubtasks.includes(s.subtask_name) 
//                                 ? "bg-blue-50 border-blue-500" 
//                                 : "bg-gray-50 hover:border-blue-400"}`}
//                           >
//                             <input
//                               type="checkbox"
//                               checked={selectedSubtasks.includes(s.subtask_name)}
//                               onChange={() => toggleSubtask(s.subtask_name)}
//                               className="hidden"
//                             />
//                             <div>
//                               <span className="text-sm font-medium block">{s.subtask_name}</span>
//                               <span className="text-xs text-gray-500">({s.category})</span>
//                             </div>
//                           </label>
//                         ))}
//                       </div>
//                     </div>
//                   ))}
//                 </div>
//               ) : (
//                 <p className="text-gray-500 italic">No subtasks available for {derivedTestType}</p>
//               )}
//             </div>

//             {/* Additional Notes Editor */}
//             <div className="md:col-span-2 bg-white p-6 rounded-2xl shadow">
//               <label className="text-sm font-medium text-gray-600 block mb-3">
//                 Additional Instructions / Notes
//               </label>
//               <div ref={holderRef} className="border rounded-lg bg-white p-4 min-h-[220px]" />
//             </div>

//             {/* File Upload */}
//             <div className="md:col-span-2 bg-white p-6 rounded-2xl shadow">
//               <label className="text-sm font-medium text-gray-600 block mb-3 flex items-center gap-2">
//                 <Upload className="w-5 h-5" />
//                 Additional Attachments (for this assignment)
//               </label>
//               <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-blue-400 transition">
//                 <Upload className="w-10 h-10 text-gray-400 mb-2" />
//                 <span className="text-sm text-gray-600">Click to upload files</span>
//                 <input type="file" multiple onChange={handleFileChange} className="hidden" disabled={loading} />
//               </label>

//               {filePreview.length > 0 && (
//                 <div className="mt-4 space-y-2">
//                   <p className="text-sm font-medium text-gray-700">Selected Files ({filePreview.length})</p>
//                   {filePreview.map((file, index) => (
//                     <div key={index} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg border">
//                       <div className="flex items-center gap-3">
//                         <Upload className="w-5 h-5 text-blue-600" />
//                         <div>
//                           <p className="text-sm font-medium truncate max-w-xs">{file.name}</p>
//                           <p className="text-xs text-gray-500">{file.size}</p>
//                         </div>
//                       </div>
//                       <button
//                         type="button"
//                         onClick={() => removeFile(index)}
//                         className="text-red-500 hover:bg-red-100 p-1.5 rounded-full transition"
//                       >
//                         <X className="w-5 h-5" />
//                       </button>
//                     </div>
//                   ))}
//                 </div>
//               )}
//             </div>

//             {/* Assign Button */}
//             <div className="md:col-span-2">
//               <button
//                 onClick={handleAssign}
//                 disabled={loading}
//                 className={`w-full py-4 rounded-2xl font-semibold text-lg shadow transition-all 
//                   ${loading ? "bg-blue-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700 text-white"}`}
//               >
//                 {loading ? "Assigning..." : "Assign Task"}
//               </button>
//             </div>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }

// export default TaskAssign;




import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import axios from "axios";
import { usePopup } from "../utils/PopupContext";
import { useNavigate } from "react-router-dom";
import EditorJS from "@editorjs/editorjs";
import Header from "@editorjs/header";
import List from "@editorjs/list";
import Paragraph from "@editorjs/paragraph";
import { Upload, X } from "lucide-react";
import AdminTag from "../components/AdminTag";
import { useT } from "../i18n";

const BASE_URL = "/api";

function TaskAssign() {
  const t = useT();
  const { showPopup } = usePopup();
  const navigate = useNavigate();
  const dropdownRef = useRef(null);
  const editorRef = useRef(null);
  const holderRef = useRef(null);

  const [projects, setProjects] = useState([]);
  const [unassignedProjects, setUnassignedProjects] = useState([]);
  // subtask id -> engineer who already has it on this project
  const [takenSubtasks, setTakenSubtasks] = useState({});
  const [projectEngineers, setProjectEngineers] = useState([]);
  // engineer id -> project he is still working on (can't take another task)
  const [busyEngineers, setBusyEngineers] = useState({});
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [project, setProject] = useState(null);
  const [engineers, setEngineers] = useState([]);
  const [clients, setClients] = useState([]);
  const [selectedEngineerId, setSelectedEngineerId] = useState("");
  const [selectedEngineerName, setSelectedEngineerName] = useState("");
  // Super Admin chooses which Tionix member manages the task
  const isSuperAdmin = localStorage.getItem("role") === "superadmin";
  const [members, setMembers] = useState([]);
  const [selectedMemberId, setSelectedMemberId] = useState("");
  useEffect(() => {
    if (!isSuperAdmin) return;
    axios.get("/api/members", { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } })
      .then((r) => setMembers(r.data || []))
      .catch(() => setMembers([]));
  }, [isSuperAdmin]);
  const [rate, setRate] = useState("");
  const [returnMode, setReturnMode] = useState("");
  const [returnAddress, setReturnAddress] = useState("");
  const [returnContact, setReturnContact] = useState("");
  const [returnMobile, setReturnMobile] = useState("");
  const [returnEmail, setReturnEmail] = useState("");
  // Return Details: error text shown under each field
  const [returnErrors, setReturnErrors] = useState({});
  const validateReturn = () => {
    const e = {};
    if (!returnMode) e.mode = "Please choose the return mode";
    if (!returnAddress.trim()) e.address = "Address is required";
    if (!returnContact.trim()) e.contact = "Contact person name is required";
    const mobile = returnMobile.trim();
    if (!mobile) e.mobile = "Mobile number is required";
    else if (!/^\+?[\d\s-]{7,20}$/.test(mobile)) e.mobile = "Enter a valid mobile number";
    if (returnEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(returnEmail.trim())) e.email = "Enter a valid email";
    return e;
  };
  const clearReturnError = (k) => setReturnErrors((prev) => (prev[k] ? { ...prev, [k]: undefined } : prev));
  const [assignMessage, setAssignMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [permissions, setPermissions] = useState([]);
  const [subtasks, setSubtasks] = useState([]);
  const [selectedSubtasks, setSelectedSubtasks] = useState([]);
  const [isAlreadyAssigned, setIsAlreadyAssigned] = useState(false);
  const [checkingAssignment, setCheckingAssignment] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  // Member's time limit for the engineer (optional)
  const [timerAmount, setTimerAmount] = useState("");
  const [timerUnit, setTimerUnit] = useState("hours");

  // Editor & Files
  const [additionalNotes, setAdditionalNotes] = useState("");
  const [additionalAttachments, setAdditionalAttachments] = useState([]);
  const [filePreview, setFilePreview] = useState([]);

  const token = localStorage.getItem("token");
  const authHeader = { headers: { Authorization: `Bearer ${token}` } };

  // ==================== EDITOR FUNCTIONS ====================
  const safeDestroyEditor = async () => {
    if (!editorRef.current) return;
    try {
      if (typeof editorRef.current.destroy === "function") {
        await editorRef.current.destroy();
      }
    } catch (err) {
      console.warn("Editor cleanup warning:", err);
    } finally {
      editorRef.current = null;
    }
  };

  const initializeEditor = useCallback(async () => {
    if (!holderRef.current || !project || isAlreadyAssigned) return;

    await safeDestroyEditor();

    try {
      const editorInstance = new EditorJS({
        holder: holderRef.current,
        autofocus: false,
        placeholder: "Write additional instructions, special requirements, or notes here...",
        tools: {
          header: Header,
          list: List,
          paragraph: Paragraph,
        },
        async onChange(api) {
          try {
            const data = await api.saver.save();
            setAdditionalNotes(JSON.stringify(data));
          } catch (e) {
            console.warn("Editor save warning:", e);
          }
        },
      });
      editorRef.current = editorInstance;
    } catch (err) {
      console.error("Failed to initialize EditorJS:", err);
    }
  }, [project, isAlreadyAssigned]);

  useEffect(() => {
    const timer = setTimeout(initializeEditor, 200);
    return () => {
      clearTimeout(timer);
      safeDestroyEditor();
    };
  }, [initializeEditor]);

  const getDescriptionText = (desc) => {
    if (!desc) return "No description provided.";
    let text = desc;
    if (typeof desc === "string" && desc.trim().startsWith("{")) {
      try {
        const parsed = JSON.parse(desc);
        if (parsed.blocks) {
          text = parsed.blocks.map(b => b.data?.text || "").join("\n\n");
        }
      } catch (e) {}
    }
    return text.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim() || "No description provided.";
  };

const openFile = (fullPath) => {
  if (!fullPath) {
    alert("No file available");
    return;
  }

  // Files are saved in the Documents folder (served at /Documents/), but the
  // project keeps the full server path (e.g. D:\\TaskManagement\\Documents\\x.pdf):
  // open it by its file name.
  const fileName = fullPath.split(/[/\\]/).pop();
  const fileUrl = `${window.location.origin}/Documents/${encodeURIComponent(fileName)}`;

  window.open(fileUrl, "_blank");
};
  // Add this inside TaskAssign component
const refreshProjects = useCallback(async () => {
  if (!token) return;

  try {
    const projRes = await axios.get(`${BASE_URL}/projects`, authHeader);
    const allProjects = projRes.data || [];

    const checked = await Promise.all(
      allProjects.map(async (p) => {
        try {
          const encodedId = encodeURIComponent(p.project_id);
          const statusRes = await axios.get(
            `${BASE_URL}/projects/${encodedId}/assignment-status`,
            authHeader
          );
          return { ...p, isAssigned: statusRes.data.is_assigned === true, assignedCount: statusRes.data.assignment_count || 0 };
        } catch {
          return { ...p, isAssigned: false };
        }
      })
    );

    setProjects(allProjects);
    setUnassignedProjects(checked);
  } catch (err) {
    console.error(err);
  }
}, [token]);
useEffect(() => {
  const handleProjectCreated = () => {
    refreshProjects();
  };

  window.addEventListener('project-created', handleProjectCreated);
  
  return () => {
    window.removeEventListener('project-created', handleProjectCreated);
  };
}, [refreshProjects]);
// Modify the original useEffect to use this function
useEffect(() => {
  refreshProjects();
}, [token, refreshProjects]);
  // ==================== LOAD PROJECTS ====================
  useEffect(() => {
    if (!token) return;

    const loadData = async () => {
      try {
        const projRes = await axios.get(`${BASE_URL}/projects`, authHeader);
        const allProjects = projRes.data || [];

        const checked = await Promise.all(
          allProjects.map(async (p) => {
            try {
              const encodedId = encodeURIComponent(p.project_id);
              const statusRes = await axios.get(
                `${BASE_URL}/projects/${encodedId}/assignment-status`,
                authHeader
              );
              return { ...p, isAssigned: statusRes.data.is_assigned === true, assignedCount: statusRes.data.assignment_count || 0 };
            } catch {
              return { ...p, isAssigned: false };
            }
          })
        );

        setProjects(allProjects);
        setUnassignedProjects(checked);
      } catch (err) {
        console.error(err);
      }
    };

    loadData();
  }, [token]);

  // Load Engineers, Clients, Permissions
  useEffect(() => {
    if (!token) return;

    axios.get(`${BASE_URL}/users`, authHeader)
      .then(res => setEngineers(res.data.filter(u => u.user_type === "engineer" && u.is_active)))
      .catch(console.error);

    axios.get(`${BASE_URL}/engineer-availability`, authHeader)
      .then(res => setBusyEngineers(res.data?.busy || {}))
      .catch(console.error);

    axios.get(`${BASE_URL}/clients`, authHeader)
      .then(res => setClients(res.data || []))
      .catch(console.error);

    axios.get(`${BASE_URL}/me`, authHeader)
      .then(res => setPermissions(res.data.permissions || []))
      .catch(console.error);
  }, [token]);

  const canAssignTask = permissions.includes("task_assign");

  // Load Selected Project
  useEffect(() => {
    if (!selectedProjectId || !token) {
      setProject(null);
      setIsAlreadyAssigned(false);
      return;
    }

    const encodedId = encodeURIComponent(selectedProjectId);
    setCheckingAssignment(true);

    Promise.all([
      axios.get(`${BASE_URL}/projects/${encodedId}`, authHeader),
      axios.get(`${BASE_URL}/projects/${encodedId}/assignment-status`, authHeader)
    ])
      .then(([projectRes, statusRes]) => {
        setProject(projectRes.data);
        // A project can be split between engineers, so it is never blocked here
        setIsAlreadyAssigned(false);
        setTakenSubtasks(statusRes.data.taken_subtasks || {});
        setProjectEngineers(statusRes.data.engineers || []);
      })
      .catch(console.error)
      .finally(() => setCheckingAssignment(false));
  }, [selectedProjectId, token]);

  const derivedTestType = useMemo(() => {
    if (!project?.project_type) return "ReTest";
    const t = project.project_type.toString().trim().toLowerCase();
    if (t === "test" || t.includes("field") || t.includes("ft")) return "Field Test";
    if (t.includes("other")) return "Other";
    return "ReTest";
  }, [project?.project_type]);

  // ==================== LOAD SUBTASKS WITH CATEGORY ====================
  useEffect(() => {
    if (!project) return;

    axios.get(`${BASE_URL}/subtasks`, authHeader)
      .then(res => {
        // Show every subtask, so the member can give the engineer any of them
        setSubtasks((res.data || []).filter(s => !s.deleted));
        setSelectedSubtasks([]);
      })
      .catch(err => {
        console.error(err);
        setSubtasks([]);
      });
  }, [project, derivedTestType]);

  // Group subtasks by test type; the project's own type comes first
  const groupedSubtasks = useMemo(() => {
    const groups = {};
    subtasks.forEach(s => {
      const type = s.test_type?.trim() || "Other";
      if (!groups[type]) groups[type] = [];
      groups[type].push(s);
    });
    return Object.entries(groups).sort(([a], [b]) =>
      (a === derivedTestType ? -1 : b === derivedTestType ? 1 : a.localeCompare(b)));
  }, [subtasks, derivedTestType]);

  const clientName = useMemo(() => {
    if (!project?.client_id) return "-";
    const client = clients.find(c =>
      String(c.client_id) === String(project.client_id) || String(c.id) === String(project.client_id)
    );
    return client?.client_name || client?.name || "-";
  }, [project?.client_id, clients]);

  const parsedAttachments = useMemo(() => {
    if (!project?.attachments) return [];
    const paths = typeof project.attachments === "string"
      ? project.attachments.split(",").map(p => p.trim()).filter(Boolean)
      : [];
    return paths.map(path => ({
      originalPath: path,
      // saved as "<unique code>_<name>": show just the name
      filename: (path.split(/[/\\]/).pop() || "Attachment").replace(/^[0-9a-fA-F-]{36}_/, "")
    }));
  }, [project?.attachments]);

  // ==================== HANDLERS ====================
  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    setAdditionalAttachments(prev => [...prev, ...selectedFiles]);
    const newPreviews = selectedFiles.map(file => ({
      name: file.name,
      size: (file.size / 1024).toFixed(1) + " KB"
    }));
    setFilePreview(prev => [...prev, ...newPreviews]);
  };

  const removeFile = (index) => {
    setAdditionalAttachments(prev => prev.filter((_, i) => i !== index));
    setFilePreview(prev => prev.filter((_, i) => i !== index));
  };

  // Selection is kept by subtask id (two subtasks can share a name in different test types)
  const isTaken = (id) => takenSubtasks[String(id)] !== undefined;
  const freeSubtasks = subtasks.filter(s => !isTaken(s.id));

  const toggleSubtask = (id) => {
    if (isTaken(id)) return;
    setSelectedSubtasks(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    const allIds = freeSubtasks.map(s => s.id);
    setSelectedSubtasks(prev =>
      prev.length === allIds.length ? [] : allIds
    );
  };

  const toggleGroup = (items) => {
    const ids = items.filter(s => !isTaken(s.id)).map(s => s.id);
    if (ids.length === 0) return;
    const allOn = ids.every(id => selectedSubtasks.includes(id));
    setSelectedSubtasks(prev =>
      allOn ? prev.filter(id => !ids.includes(id)) : [...new Set([...prev, ...ids])]
    );
  };

  const handleProjectSelect = (id) => {
    setSelectedProjectId(id);
    setIsDropdownOpen(false);
  };

  const selectedProjectForDropdown = unassignedProjects.find(
    p => String(p.project_id) === selectedProjectId
  );

  const handleAssign = async (e) => {
    e.preventDefault();
    const retErr = validateReturn();
    setReturnErrors(retErr);
    if (!canAssignTask || !selectedEngineerId || Object.values(retErr).some(Boolean) || selectedSubtasks.length === 0) {
      alert("Please fill all required fields");
      return;
    }
    if (timerAmount !== "" && !(parseFloat(timerAmount) > 0)) {
      alert("Time limit must be more than 0");
      return;
    }

    setLoading(true);
    setAssignMessage("");

    const payload = new FormData();
    payload.append("project_id", project?.project_id || "");
    payload.append("engineer_id", parseInt(selectedEngineerId));
    payload.append("engineer_name", selectedEngineerName || "");
    if (isSuperAdmin && selectedMemberId) payload.append("member_id", parseInt(selectedMemberId));
    payload.append("test_rate", rate ? parseFloat(rate) : 0);
    payload.append("return_mode", returnMode);
    payload.append("return_address", returnAddress || "");
    payload.append("return_contact", returnContact || "");
    payload.append("return_mobile", returnMobile || "");
    payload.append("return_email", returnEmail || "");
    payload.append("test_type", derivedTestType);
    payload.append("additional_notes", additionalNotes || "");
    payload.append(
      "subtasks",
      JSON.stringify(subtasks.filter(s => selectedSubtasks.includes(s.id)).map(s => s.subtask_name))
    );
    payload.append("subtask_ids", JSON.stringify(selectedSubtasks));
    if (timerAmount !== "") {
      payload.append("timer_amount", parseFloat(timerAmount));
      payload.append("timer_unit", timerUnit);
    }
    additionalAttachments.forEach(file => payload.append("additional_attachments", file));

    try {
      await axios.post(`${BASE_URL}/assign`, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data"
        }
      });

      showPopup("Task assigned successfully!", "success");

      // Reset form
      setSelectedSubtasks([]);
      setTimerAmount("");
      setReturnMode("");
      setReturnAddress("");
      setReturnContact("");
      setReturnMobile("");
      setReturnEmail("");
      setReturnErrors({});
      setRate("");
      setSelectedEngineerId("");
      setSelectedEngineerName("");
      setSelectedMemberId("");
      setAdditionalNotes("");
      setAdditionalAttachments([]);
      setFilePreview([]);

      await safeDestroyEditor();
      setTimeout(() => navigate("/dashboard"), 1500);
    } catch (err) {
      const msg = err.response?.data?.detail || "Failed to assign task";
      setAssignMessage(`❌ ${msg}`);
      showPopup(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
<div className="min-h-screen p-6 relative z-10">
      <div className="max-w-6xl mx-auto space-y-6">

        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-2xl p-8 shadow-lg">
          <h2 className="text-3xl font-semibold">Assign Task</h2>
          <p className="text-sm opacity-90 mt-2">Assign engineers and subtasks efficiently</p>
        </div>

        {assignMessage && (
          <div className="p-4 rounded-2xl text-sm bg-red-50 text-red-700 border border-red-200">
            {assignMessage}
          </div>
        )}

        {/* Project Selection */}
        <div className="bg-white p-6 rounded-2xl shadow">
          <label className="text-sm font-medium text-gray-700 mb-3 block">
            Select Project <span className="text-red-500">*</span>
          </label>
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              disabled={loading || checkingAssignment}
              className="w-full px-4 py-3.5 text-left bg-white border-2 rounded-xl flex items-center justify-between"
            >
              <span className="truncate">
                {selectedProjectForDropdown
                  ? `${selectedProjectForDropdown.project_id} — ${selectedProjectForDropdown.project_type}`
                  : "Select Project"}
              </span>
              <span className={`text-xl transition-transform ${isDropdownOpen ? "rotate-180" : ""}`}>▼</span>
            </button>

            {isDropdownOpen && (
              <div className="absolute left-0 right-0 mt-2 bg-white border border-gray-300 rounded-xl shadow-xl max-h-80 overflow-auto z-50 py-1">
                {unassignedProjects.length === 0 ? (
                  <div className="px-4 py-6 text-center text-gray-500">
                    No projects available
                  </div>
                ) : (
                  unassignedProjects.map((p) => {
                    const isCompleted = p.is_completed || !!p.end_time;
                    return (
                      <div
                        key={p.id}
                        onClick={() => handleProjectSelect(String(p.project_id))}
                        className={`px-4 py-3 hover:bg-gray-100 cursor-pointer flex items-center ${isCompleted ? "text-red-600" : "text-gray-800"}`}
                      >
                        {p.project_id} — {p.project_type}
                        {p.created_by_admin && <AdminTag className="ml-2" />}
                        {p.isAssigned && (
                          <span className="ml-2 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                            {`Assigned to ${p.assignedCount} engineer(s)`}
                          </span>
                        )}
                        {isCompleted && <span className="ml-auto text-xs font-medium">(Completed)</span>}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>

        {/* Project Details */}
        {project && (
          <div className="bg-white p-6 rounded-2xl shadow">
            {/* Project info grid, description, attachments - unchanged */}
            <h3 className="text-lg font-semibold text-gray-700 mb-5">
              Project Details
              {project.created_by_admin && <AdminTag className="ml-3" />}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm mb-8">
              {[
                ["Service", project.service || "-"],
                ["Project Title", project.project_id],
                ["Project Type", project.project_type],
                ["Client Name", clientName],
                ["Country", project.country || "-"],
                ["State", project.state || "-"],
                ["City", project.city || "-"],
                ["Address", project.address || "-"],
                ["Pickup Type", project.pickup_type || "-"],
                ["Contact Person", project.contact_person || "-"],
                ["Phone", project.phone || "-"],
                ["No. of Days", project.no_of_days || project.total_days_assigned || "-"],
                ["Customer Deadline", project.deadline ? new Date(project.deadline).toLocaleDateString() : "-"],
              ].map(([label, value], i) => (
                <div key={i} className="bg-gray-50 p-3 rounded-lg border">
                  <p className="text-gray-500 text-xs">{label}</p>
                  <p className="font-medium">{value}</p>
                </div>
              ))}
            </div>

            {/* Description & Attachments (same as before) */}
            <div className="space-y-8">
              {project.project_type?.toLowerCase() !== "other" && project.description && (
                <div>
                  <p className="text-gray-500 text-xs mb-2 font-medium">Description</p>
                  <div className="bg-gray-50 p-5 rounded-xl border text-sm leading-relaxed whitespace-pre-wrap">
                    {getDescriptionText(project.description)}
                  </div>
                </div>
              )}
              {(project.project_type?.toLowerCase() === "other" || project.other_description) && (
                <div>
                  <p className="text-gray-500 text-xs mb-2 font-medium">
                    {project.project_type?.toLowerCase() === "other" ? "Other Description" : "Additional Description"}
                  </p>
                  <div className="bg-gray-50 p-5 rounded-xl border text-sm leading-relaxed whitespace-pre-wrap">
                    {getDescriptionText(project.other_description || project.description)}
                  </div>
                </div>
              )}
            </div>

            {parsedAttachments.length > 0 && (
              <div className="mt-8">
                <p className="text-gray-500 text-xs mb-3 font-medium">Attachments</p>
                <div className="flex flex-wrap gap-3">
                  {parsedAttachments.map((att, i) => (
                    <button
                      key={i}
                      onClick={() => openFile(att.originalPath)}
                      className="flex items-center gap-2 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 px-5 py-2.5 rounded-xl text-sm transition-all"
                    >
                      📎 {att.filename}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Engineers already on this project */}
        {project && projectEngineers.length > 0 && (
          <div className="bg-blue-50 border border-blue-200 text-blue-900 p-5 rounded-2xl shadow">
            <p className="font-semibold">Already working on this project</p>
            <ul className="text-sm mt-2 space-y-1">
              {projectEngineers.map(e => (
                <li key={e.task_id}>
                  <span translate="no">{e.engineer_name || "Engineer"}</span>
                  {" — "}
                  <span>{`${e.subtask_ids.length} subtask(s)`}</span>
                  {!e.open && <span>{" (done)"}</span>}
                </li>
              ))}
            </ul>
            <p className="text-sm mt-2">
              {freeSubtasks.length > 0
                ? "You can give the remaining subtasks to another engineer below."
                : "Every subtask is already given to an engineer."}
            </p>
          </div>
        )}

        {/* Already Assigned Warning */}
        {project && isAlreadyAssigned && (
          <div className="bg-yellow-50 border border-yellow-300 text-yellow-800 p-5 rounded-2xl flex gap-4 shadow">
            <span className="text-3xl">⚠️</span>
            <div>
              <p className="font-semibold">Already Assigned</p>
              <p className="text-sm">This project has already been assigned to an engineer.</p>
            </div>
          </div>
        )}

        {/* Main Assign Form */}
        {project && !isAlreadyAssigned && (
          <div className="grid md:grid-cols-2 gap-6">

            {/* Engineer & Return Details (unchanged) */}
            <div className="bg-white p-6 rounded-2xl shadow space-y-4">
              <h3 className="font-semibold text-gray-700">Engineer Assignment <span className="text-red-500">*</span></h3>
              <select
                value={selectedEngineerId}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedEngineerId(val);
                  const eng = engineers.find(en => String(en.id) === val);
                  if (eng) {
                    setSelectedEngineerName(eng.name);
                    setSelectedMemberId(eng.manager_id ? String(eng.manager_id) : "");
                    setRate(derivedTestType === "Field Test" ? (eng.ft_test_rate_per_day || 0) : (eng.retest_rate_per_day || 0));
                  }
                }}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:border-blue-500"
              >
                <option value="">Select Engineer</option>
                {engineers.map(eng => {
                  const busyOn = busyEngineers[String(eng.id)];
                  return (
                    <option key={eng.id} value={eng.id} disabled={busyOn !== undefined}>
                      {busyOn !== undefined ? `${eng.name} (${t("Assigned")} 🔒 ${busyOn})` : eng.name}
                    </option>
                  );
                })}
              </select>
              {Object.keys(busyEngineers).length > 0 && (
                <p className="text-xs text-gray-500">
                  🔒 = still working on another task. They can be assigned again once they press "I have completed".
                </p>
              )}
              <div className="relative">
    <input
      value={rate ? `${rate} / per day` : ""}
      readOnly
      className="w-full px-4 py-3 bg-gray-100 border border-gray-300 rounded-xl"
    />
  </div>
              {isSuperAdmin && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t("Tionix member for this task")}</label>
                  <select
                    value={selectedMemberId}
                    onChange={(e) => setSelectedMemberId(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:border-blue-500"
                  >
                    <option value="">{t("Choose member")}</option>
                    {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">{t("This member manages the task: approves the device proof, timer and completion.")}</p>
                </div>
              )}
            </div>

            <div className="bg-white p-6 rounded-2xl shadow space-y-4">
              <h3 className="font-semibold text-gray-700">
  Return Details <span className="text-red-500">*</span>
</h3>

{(() => {
  const box = (k) => `w-full px-4 py-3 border rounded-xl ${returnErrors[k] ? "border-red-500" : "border-gray-300"}`;
  const Err = ({ k }) => returnErrors[k] ? <p className="text-red-600 text-xs mt-1 font-medium">{t(returnErrors[k])}</p> : null;
  const Lbl = ({ text, req }) => (
    <label className="block text-sm font-medium text-gray-600 mb-1">
      {t(text)} {req && <span className="text-red-500">*</span>}
    </label>
  );
  return (
    <>
      <div>
        <Lbl text="Return Mode" req />
        <select value={returnMode} onChange={e => { setReturnMode(e.target.value); clearReturnError("mode"); }} className={box("mode")}>
          <option value="">Return Mode </option>
          <option value="By Hand">By Hand</option>
          <option value="Courier">Courier</option>
        </select>
        <Err k="mode" />
      </div>
      <div>
        <Lbl text="Address" req />
        <input placeholder="Address" value={returnAddress}
          onChange={e => { setReturnAddress(e.target.value); clearReturnError("address"); }} className={box("address")} />
        <Err k="address" />
      </div>
      <div>
        <Lbl text="Contact Person Name" req />
        <input placeholder="Contact Person Name" value={returnContact}
          onChange={e => { setReturnContact(e.target.value); clearReturnError("contact"); }} className={box("contact")} />
        <Err k="contact" />
      </div>
      <div>
        <Lbl text="Mobile Number" req />
        <input placeholder="Mobile Number" maxLength={20} value={returnMobile}
          onChange={e => { setReturnMobile(e.target.value); clearReturnError("mobile"); }} className={box("mobile")} />
        <Err k="mobile" />
      </div>
      <div>
        <Lbl text="Email" />
        <input placeholder="Email" value={returnEmail}
          onChange={e => { setReturnEmail(e.target.value); clearReturnError("email"); }} className={box("email")} />
        <Err k="email" />
      </div>
    </>
  );
})()}
            </div>

            {/* Subtasks with Category - NEW DESIGN */}
            <div className="md:col-span-2 bg-white p-6 rounded-2xl shadow">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-gray-700">Subtask Assignment <span className="text-red-500">*</span></h3>
                <button onClick={handleSelectAll} className="text-blue-600 text-sm hover:underline">
                  {freeSubtasks.length > 0 && selectedSubtasks.length === freeSubtasks.length ? "Unselect All" : "Select All"}
                </button>
              </div>

              <p className="text-sm text-gray-600 mb-4">
                All subtasks are listed. This project is: <b>{derivedTestType}</b>
                <span className="ml-3 text-blue-700">{`${selectedSubtasks.length} selected`}</span>
              </p>

              {groupedSubtasks.length > 0 ? (
                <div className="space-y-8">
                  {groupedSubtasks.map(([type, items]) => (
                    <div key={type}>
                      <div className="flex items-center justify-between mb-3 border-b pb-2">
                        <h4 className="font-medium text-gray-700">
                          {type}
                          {type === derivedTestType && (
                            <span className="ml-2 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">This project</span>
                          )}
                        </h4>
                        <button type="button" onClick={() => toggleGroup(items)} className="text-blue-600 text-xs hover:underline">
                          {items.filter(s => !isTaken(s.id)).length > 0 &&
                            items.filter(s => !isTaken(s.id)).every(s => selectedSubtasks.includes(s.id)) ? "Unselect group" : "Select group"}
                        </button>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                        {items.map(s => {
                          const on = selectedSubtasks.includes(s.id);
                          const takenBy = takenSubtasks[String(s.id)];
                          return (
                            <label
                              key={s.id}
                              title={takenBy ? `Already given to ${takenBy}` : undefined}
                              className={`p-4 rounded-xl border transition-all flex items-center gap-2
                                ${takenBy ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed"
                                  : on ? "bg-blue-50 border-blue-500 cursor-pointer" : "bg-gray-50 hover:border-blue-400 cursor-pointer"}`}
                            >
                              <input
                                type="checkbox"
                                checked={on || !!takenBy}
                                disabled={!!takenBy}
                                onChange={() => toggleSubtask(s.id)}
                                className="w-4 h-4 accent-blue-600"
                              />
                              <div>
                                <span className="text-sm font-medium block">{s.subtask_name}</span>
                                {s.category && <span className="text-xs text-gray-500">({s.category})</span>}
                                {takenBy && <span className="text-xs text-gray-500 block">{`🔒 ${takenBy}`}</span>}
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 italic">No subtasks yet. Add them on the Subtask page first.</p>
              )}
            </div>

            {/* Time limit for the engineer */}
            <div className="md:col-span-2 bg-white p-6 rounded-2xl shadow">
              <h3 className="font-semibold text-gray-700">Time Limit for the Engineer</h3>
              <p className="text-sm text-gray-500 mt-1 mb-4">
                Optional. The timer counts only during a session: it starts when you press Start in Manage Task and pauses when you press End. You can pause, resume, give more time
                or set a new end later on the Deadlines &amp; Reviews page.
                {project.deadline && (
                  <span className="block mt-1 text-gray-700">
                    {`Customer deadline: ${new Date(project.deadline).toLocaleDateString()}`}
                  </span>
                )}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={timerAmount}
                  onChange={(e) => setTimerAmount(e.target.value)}
                  placeholder="e.g. 8"
                  className="w-32 px-4 py-3 border border-gray-300 rounded-xl"
                />
                <select
                  value={timerUnit}
                  onChange={(e) => setTimerUnit(e.target.value)}
                  className="px-4 py-3 border border-gray-300 rounded-xl"
                >
                  <option value="minutes">Minutes</option>
                  <option value="hours">Hours</option>
                  <option value="days">Days</option>
                </select>
                <div className="flex flex-wrap gap-2">
                  {[2, 3, 7, 8, 9, 10].map(n => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setTimerAmount(String(n))}
                      className={`px-3 py-1.5 rounded-lg border text-sm ${String(n) === timerAmount ? "bg-blue-600 text-white border-blue-600" : "bg-gray-50 hover:border-blue-400"}`}
                    >
                      {n}
                    </button>
                  ))}
                  {timerAmount !== "" && (
                    <button type="button" onClick={() => setTimerAmount("")} className="px-3 py-1.5 text-sm text-gray-500 hover:underline">
                      No timer
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Additional Notes Editor */}
            <div className="md:col-span-2 bg-white p-6 rounded-2xl shadow">
              <label className="text-sm font-medium text-gray-600 block mb-3">
                Additional Instructions / Notes
              </label>
              <div ref={holderRef} className="border rounded-lg bg-white p-4 min-h-[220px]" />
            </div>

            {/* File Upload */}
            <div className="md:col-span-2 bg-white p-6 rounded-2xl shadow">
              <label className="text-sm font-medium text-gray-600 block mb-3 flex items-center gap-2">
                <Upload className="w-5 h-5" />
                Additional Attachments (for this assignment)
              </label>
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-blue-400 transition">
                <Upload className="w-10 h-10 text-gray-400 mb-2" />
                <span className="text-sm text-gray-600">Click to upload files</span>
                <input type="file" multiple onChange={handleFileChange} className="hidden" disabled={loading} />
              </label>

              {filePreview.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="text-sm font-medium text-gray-700">Selected Files ({filePreview.length})</p>
                  {filePreview.map((file, index) => (
                    <div key={index} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg border">
                      <div className="flex items-center gap-3">
                        <Upload className="w-5 h-5 text-blue-600" />
                        <div>
                          <p className="text-sm font-medium truncate max-w-xs">{file.name}</p>
                          <p className="text-xs text-gray-500">{file.size}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        className="text-red-500 hover:bg-red-100 p-1.5 rounded-full transition"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Assign Button */}
            <div className="md:col-span-2">
              <button
                onClick={handleAssign}
                disabled={loading}
                className={`w-full py-4 rounded-2xl font-semibold text-lg shadow transition-all 
                  ${loading ? "bg-blue-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700 text-white"}`}
              >
                {loading ? "Assigning..." : "Assign Task"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default TaskAssign;