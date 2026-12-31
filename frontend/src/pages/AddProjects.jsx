// // import { useState, useEffect, useRef, useCallback } from "react";
// // import EditorJS from "@editorjs/editorjs";
// // import Header from "@editorjs/header";
// // import List from "@editorjs/list";
// // import Paragraph from "@editorjs/paragraph";
// // import axios from "axios";

// // import { CountrySelect } from "react-country-state-city";
// // import "react-country-state-city/dist/react-country-state-city.css";

// // import { usePopup } from "../utils/PopupContext";
// // import { useNavigate } from "react-router-dom";
// // import { CheckCircle, X, Upload, ChevronDown, ChevronUp, FileText, ExternalLink } from "lucide-react";

// // function ProjectAdd() {
// //   const API = "http://127.0.0.1:8000/api";
// //   const today = new Date().toISOString().split("T")[0];

// //   const { showPopup } = usePopup();
// //   const navigate = useNavigate();

// //   const [form, setForm] = useState({
// //     project_id: "",
// //     project_type: "test",
// //     project_date: today,
// //     start_date: "",
// //     deadline: "",
// //     pickup_type: "hand",
// //     contact_person: "",
// //     phone: "",
// //     address: "",
// //     country: null,
// //     state: null,
// //     city: null,
// //     description: "",
// //     attachments: [],
// //     other_description: "",
// //     service: "",
// //   });

// //   const [loading, setLoading] = useState(false);
// //   const [fieldErrors, setFieldErrors] = useState({});
// //   const [isValid, setIsValid] = useState(false);
// //   const [touched, setTouched] = useState({});
// //   const [submitted, setSubmitted] = useState(false);
// //   const [filePreview, setFilePreview] = useState([]);

// //   const [existingProjects, setExistingProjects] = useState([]);
// //   const [checkingProjectId, setCheckingProjectId] = useState(false);
// //   const [showExistingDetails, setShowExistingDetails] = useState(false);

// //   const editorRef = useRef(null);
// //   const debounceTimerRef = useRef(null);

// //   const getFinancialYear = () => {
// //     const date = new Date();
// //     const year = date.getFullYear();
// //     const month = date.getMonth() + 1;
// //     if (month >= 4) {
// //       return `${year}-${(year + 1).toString().slice(2)}`;
// //     } else {
// //       return `${year - 1}-${year.toString().slice(2)}`;
// //     }
// //   };

// //   const generateServiceNumber = async (type) => {
// //     const fy = getFinancialYear();
// //     const prefix = type === "test" ? "FT" : type === "retest" ? "RT" : "OT";

// //     try {
// //       const token = localStorage.getItem("token");
// //       const res = await axios.get(`${API}/projects`, {
// //         headers: { Authorization: `Bearer ${token}` }
// //       });

// //       const relevant = res.data
// //         .map(p => p.service)
// //         .filter(s => s && s.includes(`TS/${fy}/${prefix}`));

// //       if (relevant.length === 0) return `TS/${fy}/${prefix}0001`;

// //       let maxNum = 0;
// //       relevant.forEach(s => {
// //         const match = s.match(/(\d{4})$/);
// //         if (match) {
// //           const num = parseInt(match[1]);
// //           if (num > maxNum) maxNum = num;
// //         }
// //       });

// //       const nextNum = (maxNum + 1).toString().padStart(4, '0');
// //       return `TS/${fy}/${prefix}${nextNum}`;

// //     } catch (err) {
// //       console.error(err);
// //       return `TS/${fy}/${prefix}0001`;
// //     }
// //   };

// //   const validateForm = () => {
// //     const errors = {};
// //     if (!form.project_id?.trim()) errors.project_id = "Project Title is required";
// //     if (!form.project_type) errors.project_type = "Project type is required";
// //     if (!form.country) errors.country = "Country is required";
// //     if (!form.contact_person?.trim()) errors.contact_person = "Contact person is required";
// //     if (!form.phone) errors.phone = "Phone is required";
// //     else if (!/^\d{10}$/.test(form.phone)) errors.phone = "Phone must be exactly 10 digits";
// //     if (!form.address?.trim()) errors.address = "Address is required";

// //     if (form.project_type === "other" && !form.other_description?.trim()) {
// //       errors.other_description = "Other description is required";
// //     }

// //     if (form.start_date && form.deadline) {
// //       if (new Date(form.deadline) <= new Date(form.start_date))
// //         errors.deadline = "Deadline must be after start date";
// //     }

// //     setFieldErrors(errors);
// //     return Object.keys(errors).length === 0;
// //   };

// //   const checkExistingProject = useCallback(async (projectId) => {
// //     if (!projectId?.trim()) {
// //       setExistingProjects([]);
// //       setShowExistingDetails(false);
// //       return;
// //     }
// //     setCheckingProjectId(true);
// //     try {
// //       const token = localStorage.getItem("token");
// //       const res = await axios.get(
// //         `${API}/projects/check/${encodeURIComponent(projectId.trim())}`,
// //         { headers: { Authorization: `Bearer ${token}` } }
// //       );
// //       if (res.data?.exists) {
// //         setExistingProjects(res.data.projects || []);
// //         setShowExistingDetails(true);
// //       } else {
// //         setExistingProjects([]);
// //         setShowExistingDetails(false);
// //       }
// //     } catch (err) {
// //       console.error(err);
// //       setExistingProjects([]);
// //       setShowExistingDetails(false);
// //     } finally {
// //       setCheckingProjectId(false);
// //     }
// //   }, [API]);

// //   useEffect(() => {
// //     if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
// //     debounceTimerRef.current = setTimeout(() => checkExistingProject(form.project_id), 600);
// //     return () => clearTimeout(debounceTimerRef.current);
// //   }, [form.project_id, checkExistingProject]);

// //   // Auto-generate service number
// //   useEffect(() => {
// //     const generate = async () => {
// //       const newService = await generateServiceNumber(form.project_type);
// //       setForm(prev => ({ ...prev, service: newService }));
// //     };
// //     generate();
// //   }, [form.project_type]);

// //   // EditorJS
// //   useEffect(() => {
// //     if (!editorRef.current) {
// //       const editor = new EditorJS({
// //         holder: "editorjs",
// //         autofocus: true,
// //         tools: { header: Header, list: List, paragraph: Paragraph },
// //         async onChange(api) {
// //           const data = await api.saver.save();
// //           setForm(prev => ({ ...prev, description: JSON.stringify(data) }));
// //         },
// //       });
// //       editorRef.current = editor;
// //     }
// //     return () => {
// //       if (editorRef.current) {
// //         editorRef.current.destroy();
// //         editorRef.current = null;
// //       }
// //     };
// //   }, []);

// //   useEffect(() => setIsValid(validateForm()), [form]);

// //   const showError = (key) => (touched[key] || submitted) && fieldErrors[key];

// //   const handleFileChange = (e) => {
// //     const selectedFiles = Array.from(e.target.files);
// //     setForm(prev => ({ ...prev, attachments: [...prev.attachments, ...selectedFiles] }));

// //     const newPreviews = selectedFiles.map(file => ({
// //       name: file.name,
// //       size: (file.size / 1024).toFixed(1) + " KB"
// //     }));
// //     setFilePreview(prev => [...prev, ...newPreviews]);
// //   };

// //   const removeFile = (index) => {
// //     setForm(prev => ({
// //       ...prev,
// //       attachments: prev.attachments.filter((_, i) => i !== index)
// //     }));
// //     setFilePreview(prev => prev.filter((_, i) => i !== index));
// //   };

// //   const openFile = (filePath) => {
// //     if (!filePath) return alert("No file path available");
// //     const fileName = filePath.split(/[/\\]/).pop();
// //     window.open(`http://127.0.0.1:8000/Documents/${fileName}`, '_blank');
// //   };

// //   const getDescriptionText = (desc) => {
// //     if (!desc) return "No description provided.";
// //     let text = desc;
// //     if (typeof desc === "string" && desc.trim().startsWith("{")) {
// //       try {
// //         const parsed = JSON.parse(desc);
// //         if (parsed.blocks) {
// //           text = parsed.blocks.map(b => b.data?.text || "").join("\n\n");
// //         }
// //       } catch (e) {}
// //     }
// //     return text.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim() || "No description provided.";
// //   };

// //   const submit = async () => {
// //     setSubmitted(true);
// //     const currentToken = localStorage.getItem("token");
// //     if (!currentToken) {
// //       showPopup("Please login first", { type: "warning" });
// //       return;
// //     }
// //     if (!validateForm()) {
// //       showPopup("Please fix the highlighted errors", { type: "error" });
// //       return;
// //     }

// //     setLoading(true);
// //     try {
// //       const payload = new FormData();
// //       payload.append("project_id", form.project_id.trim());
// //       payload.append("project_type", form.project_type);
// //       payload.append("project_date", form.project_date || "");
// //       payload.append("start_date", form.start_date || "");
// //       payload.append("deadline", form.deadline || "");
// //       payload.append("pickup_type", form.pickup_type);
// //       payload.append("contact_person", form.contact_person.trim());
// //       payload.append("phone", form.phone);
// //       payload.append("address", form.address || "");
// //       payload.append("country", form.country?.name || "");
// //       payload.append("state", form.state?.name || "");
// //       payload.append("city", form.city?.name || "");
// //       payload.append("description", form.description || "");
// //       payload.append("service", form.service);
// //       payload.append("other_description", form.other_description || "");

// //       form.attachments.forEach(file => payload.append("attachments", file));

// //       await axios.post(`${API}/projects`, payload, {
// //         headers: {
// //           Authorization: `Bearer ${currentToken}`,
// //           "Content-Type": "multipart/form-data"
// //         }
// //       });

// //       showPopup("Project created successfully", { type: "success" });
// //       navigate("/project-list");
// //     } catch (error) {
// //       if (error.response?.status === 401) {
// //         showPopup("Session expired. Please login again.", { type: "warning" });
// //         localStorage.removeItem("token");
// //       } else {
// //         showPopup(error.response?.data?.detail || "Failed to create project.", { type: "error" });
// //       }
// //     } finally {
// //       setLoading(false);
// //     }
// //   };

// //   const renderInput = (label, key, type = "text", disabled = false) => {
// //     const err = showError(key);
// //     const value = form[key];
// //     return (
// //       <div className="space-y-1">
// //         <label className="text-sm font-medium text-gray-600">
// //           {label} {key !== "service" && <span className="text-red-500">*</span>}
// //         </label>
// //         <input
// //           type={type}
// //           value={value || ""}
// //           onChange={(e) => {
// //             if (disabled) return;
// //             let val = e.target.value;
// //             if (key === "phone") val = val.replace(/\D/g, "");
// //             setForm({ ...form, [key]: val });
// //           }}
// //           onBlur={() => !disabled && setTouched({ ...touched, [key]: true })}
// //           className={`w-full px-3 py-2 rounded-lg border bg-gray-50 focus:ring-2
// //             ${err ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-blue-500"}
// //             ${disabled ? "bg-gray-100 cursor-not-allowed" : ""}`}
// //           disabled={disabled || loading}
// //         />
// //         {err && <p className="text-red-500 text-xs">{err}</p>}
// //       </div>
// //     );
// //   };

// //   return (
// //       <div className="min-h-screen p-6 relative z-10 bg-transparent">
// //       <div className="max-w-5xl mx-auto space-y-6">
// //         <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-6 shadow">
// //           <h2 className="text-2xl font-semibold">Create New Project</h2>
// //         </div>

// //         <div className="bg-white rounded-2xl shadow p-6 space-y-6">
// //           <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
// //             {renderInput("Service Number", "service", "text", true)}

// //             <div className="relative">
// //               {renderInput("Project Title", "project_id")}
// //               {checkingProjectId && (
// //                 <div className="absolute right-3 top-9">
// //                   <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
// //                 </div>
// //               )}
// //             </div>

// //             {/* Project Type */}
// //             <div>
// //               <label className="text-sm font-medium text-gray-600">
// //                 Project Type <span className="text-red-500">*</span>
// //               </label>
// //               <select
// //                 value={form.project_type}
// //                 onChange={(e) => setForm({ ...form, project_type: e.target.value })}
// //                 className="w-full px-3 py-2 rounded-lg border bg-gray-50 focus:ring-2 focus:ring-blue-500"
// //                 disabled={loading}
// //               >
// //                 <option value="test">Field Test</option>
// //                 <option value="retest">Retest</option>
// //                 <option value="other">Other</option>
// //               </select>
// //             </div>

// //             {/* Other Description - RIGHT AFTER PROJECT TYPE */}
// //             {form.project_type === "other" && (
// //               <div className="md:col-span-2">
// //                 <label className="text-sm font-medium text-gray-600">
// //                   Other Description <span className="text-red-500">*</span>
// //                 </label>
// //                 <textarea
// //                   value={form.other_description}
// //                   onChange={(e) => setForm({ ...form, other_description: e.target.value })}
// //                   placeholder="Please describe the nature of this project..."
// //                   className="w-full px-3 py-3 rounded-lg border bg-gray-50 focus:ring-2 focus:ring-blue-500"
// //                   rows={4}
// //                   disabled={loading}
// //                 />
// //                 {showError("other_description") && (
// //                   <p className="text-red-500 text-xs mt-1">{fieldErrors.other_description}</p>
// //                 )}
// //               </div>
// //             )}

// //             {renderInput("Project Date", "project_date", "date")}
// //             {renderInput("Start Date", "start_date", "date")}

// //             <div>
// //               {renderInput("Deadline", "deadline", "date")}
// //               {showError("deadline") && <p className="text-red-500 text-xs">{fieldErrors.deadline}</p>}
// //             </div>

// //             <div>
// //               <label className="text-sm font-medium text-gray-600">Country <span className="text-red-500">*</span></label>
// //               <CountrySelect
// //                 onChange={(country) => setForm({ ...form, country, city: null })}
// //                 placeHolder="Select Country"
// //                 disabled={loading}
// //               />
// //               {showError("country") && <p className="text-red-500 text-xs">{fieldErrors.country}</p>}
// //             </div>

// //             <div className="space-y-1">
// //               <label className="text-sm font-medium text-gray-600">City (Optional)</label>
// //               <input
// //                 type="text"
// //                 placeholder="Enter City"
// //                 value={form.city?.name || ""}
// //                 onChange={(e) => setForm({ ...form, city: e.target.value ? { name: e.target.value } : null })}
// //                 className="w-full px-3 py-2 rounded-lg border bg-gray-50 focus:ring-2 focus:ring-blue-500"
// //                 disabled={!form.country || loading}
// //               />
// //             </div>

// //             <div>
// //               <label className="text-sm font-medium text-gray-600">Pickup Type</label>
// //               <select
// //                 value={form.pickup_type}
// //                 onChange={(e) => setForm({ ...form, pickup_type: e.target.value })}
// //                 className="w-full px-3 py-2 rounded-lg border bg-gray-50"
// //                 disabled={loading}
// //               >
// //                 <option value="hand">By Hand</option>
// //                 <option value="courier">Courier</option>
// //               </select>
// //             </div>
// //           </div>

// //           {/* Rest of the form */}
// //           <div className="grid grid-cols-1 md:grid-cols-2 gap-5 border-t pt-5">
// //             {renderInput("Contact Person Name", "contact_person")}
// //             {renderInput("Phone", "phone")}

// //             <div className="md:col-span-2">
// //               <label className="text-sm font-medium text-gray-600">
// //                 Address <span className="text-red-500">*</span>
// //               </label>
// //               <textarea
// //                 value={form.address}
// //                 onChange={(e) => setForm({ ...form, address: e.target.value })}
// //                 className="w-full px-3 py-2 rounded-lg border bg-gray-50"
// //                 rows={3}
// //                 disabled={loading}
// //               />
// //               {showError("address") && <p className="text-red-500 text-xs">{fieldErrors.address}</p>}
// //             </div>
// //           </div>

// //           {/* Existing Projects Warning */}
// //           {existingProjects.length > 0 && (
// //             <div className="border border-gray-200 rounded-xl overflow-hidden mt-6">
// //               <button
// //                 onClick={() => setShowExistingDetails(!showExistingDetails)}
// //                 className="w-full px-5 py-4 flex items-center justify-between bg-gray-50 hover:bg-gray-100 transition-all text-left font-medium"
// //               >
// //                 <div className="flex items-center gap-3">
// //                   <CheckCircle className="w-5 h-5 text-emerald-600" />
// //                   Found {existingProjects.length} Existing Project{existingProjects.length > 1 ? "s" : ""} with this ID
// //                 </div>
// //                 {showExistingDetails ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
// //               </button>

// //               {showExistingDetails && (
// //                 <div className="p-6 bg-white border-t space-y-8">
// //                   {existingProjects.map((proj, index) => (
// //                     <div key={index} className="border border-gray-100 rounded-lg p-6 bg-gray-50">
// //                       <h4 className="font-semibold text-lg mb-4">
// //                         Existing Project #{index + 1}: <span className="text-emerald-700">{proj.project_id}</span>
// //                       </h4>
// //                       {/* ... existing project details ... */}
// //                     </div>
// //                   ))}
// //                 </div>
// //               )}
// //             </div>
// //           )}

// //           {/* Description Editor */}
// //           <div className="bg-white rounded-2xl shadow p-6 mt-6">
// //             <label className="text-sm font-medium text-gray-600 block mb-2">
// //               Description <span className="text-red-500">*</span>
// //             </label>
// //             <div id="editorjs" className="border rounded-lg bg-white p-4 min-h-[200px]"></div>
// //           </div>

// //           {/* Attachments */}
// //           <div className="bg-white rounded-2xl shadow p-6">
// //             <label className="text-sm font-medium text-gray-600 block mb-3 flex items-center gap-2">
// //               <Upload className="w-5 h-5" />
// //               Attachments (Multiple files allowed)
// //             </label>
// //             <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-blue-400 transition">
// //               <Upload className="w-10 h-10 text-gray-400 mb-2" />
// //               <span className="text-sm text-gray-600">Click to upload files</span>
// //               <input type="file" multiple onChange={handleFileChange} className="hidden" disabled={loading} />
// //             </label>

// //             {filePreview.length > 0 && (
// //               <div className="mt-4 space-y-2">
// //                 <p className="text-sm font-medium text-gray-700">Selected Files ({filePreview.length})</p>
// //                 {filePreview.map((file, index) => (
// //                   <div key={index} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg border">
// //                     <div className="flex items-center gap-3">
// //                       <Upload className="w-5 h-5 text-blue-600" />
// //                       <div>
// //                         <p className="text-sm font-medium truncate max-w-xs">{file.name}</p>
// //                         <p className="text-xs text-gray-500">{file.size}</p>
// //                       </div>
// //                     </div>
// //                     <button onClick={() => removeFile(index)} className="text-red-500 hover:bg-red-100 p-1.5 rounded-full transition">
// //                       <X className="w-5 h-5" />
// //                     </button>
// //                   </div>
// //                 ))}
// //               </div>
// //             )}
// //           </div>

// //           <div className="bg-white rounded-2xl shadow p-4 flex justify-end">
// //             <button
// //               onClick={submit}
// //               disabled={loading || !isValid}
// //               className={`px-8 py-2.5 rounded-lg text-white transition
// //                 ${loading || !isValid ? "bg-blue-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700"}`}
// //             >
// //               {loading ? "Creating Project..." : "Create Project"}
// //             </button>
// //           </div>
// //         </div>
// //       </div>
// //     </div>
// //   );
// // }

// // export default ProjectAdd;
// import { useState, useEffect, useRef, useCallback } from "react";
// import EditorJS from "@editorjs/editorjs";
// import Header from "@editorjs/header";
// import List from "@editorjs/list";
// import Paragraph from "@editorjs/paragraph";
// import axios from "axios";

// import { CountrySelect } from "react-country-state-city";
// import "react-country-state-city/dist/react-country-state-city.css";

// import { usePopup } from "../utils/PopupContext";
// import { useNavigate } from "react-router-dom";
// import { CheckCircle, X, Upload, ChevronDown, ChevronUp } from "lucide-react";

// function ProjectAdd() {
//   const API = "/api";
//   const today = new Date().toISOString().split("T")[0];

//   const { showPopup } = usePopup();
//   const navigate = useNavigate();

//   const [form, setForm] = useState({
//     project_id: "",
//     project_type: "test",
//     project_date: today,
//     start_date: "",
//     deadline: "",
//     pickup_type: "hand",
//     contact_person: "",
//     phone: "",
//     address: "",
//     country: null,
//     state: null,
//     city: null,
//     description: "",
//     attachments: [],
//     other_description: "",
//     service: "",
//   });

//   const [loading, setLoading] = useState(false);
//   const [fieldErrors, setFieldErrors] = useState({});
//   const [isValid, setIsValid] = useState(false);
//   const [touched, setTouched] = useState({});
//   const [submitted, setSubmitted] = useState(false);
//   const [filePreview, setFilePreview] = useState([]);

//   const [existingProjects, setExistingProjects] = useState([]);
//   const [checkingProjectId, setCheckingProjectId] = useState(false);
//   const [showExistingDetails, setShowExistingDetails] = useState(false);

//   const editorRef = useRef(null);
//   const debounceTimerRef = useRef(null);

//   // Financial Year
//   const getFinancialYear = () => {
//     const date = new Date();
//     const year = date.getFullYear();
//     const month = date.getMonth() + 1;
//     return month >= 4 
//       ? `${year}-${(year + 1).toString().slice(2)}` 
//       : `${year - 1}-${year.toString().slice(2)}`;
//   };

//   const generateServiceNumber = async (type) => {
//     const fy = getFinancialYear();
//     const prefix = type === "test" ? "FT" : type === "retest" ? "RT" : "OT";

//     try {
//       const token = localStorage.getItem("token");
//       const res = await axios.get(`${API}/projects`, {
//         headers: { Authorization: `Bearer ${token}` }
//       });

//       const relevant = res.data
//         .map(p => p.service)
//         .filter(s => s && s.includes(`TS/${fy}/${prefix}`));

//       if (relevant.length === 0) return `TS/${fy}/${prefix}0001`;

//       let maxNum = 0;
//       relevant.forEach(s => {
//         const match = s.match(/(\d{4})$/);
//         if (match) maxNum = Math.max(maxNum, parseInt(match[1]));
//       });

//       const nextNum = (maxNum + 1).toString().padStart(4, '0');
//       return `TS/${fy}/${prefix}${nextNum}`;
//     } catch (err) {
//       console.error(err);
//       return `TS/${fy}/${prefix}0001`;
//     }
//   };

//   const validateForm = () => {
//     const errors = {};
//     if (!form.project_id?.trim()) errors.project_id = "Project Title is required";
//     if (!form.project_type) errors.project_type = "Project type is required";
//     if (!form.country) errors.country = "Country is required";
//     if (!form.contact_person?.trim()) errors.contact_person = "Contact person is required";
//     if (!form.phone) errors.phone = "Phone number is required";
//     else if (!/^\+?\d{10,15}$/.test(form.phone)) errors.phone = "Invalid phone (e.g. +919876543210)";

//     if (!form.address?.trim()) errors.address = "Address is required";

//     if (form.project_type === "other" && !form.other_description?.trim()) {
//       errors.other_description = "Other description is required";
//     }

//     if (form.start_date && form.deadline) {
//       if (new Date(form.deadline) <= new Date(form.start_date))
//         errors.deadline = "Deadline must be after start date";
//     }

//     setFieldErrors(errors);
//     return Object.keys(errors).length === 0;
//   };

//   const checkExistingProject = useCallback(async (projectId) => {
//     if (!projectId?.trim()) {
//       setExistingProjects([]);
//       setShowExistingDetails(false);
//       return;
//     }
//     setCheckingProjectId(true);
//     try {
//       const token = localStorage.getItem("token");
//       const res = await axios.get(
//         `${API}/projects/check/${encodeURIComponent(projectId.trim())}`,
//         { headers: { Authorization: `Bearer ${token}` } }
//       );
//       if (res.data?.exists) {
//         setExistingProjects(res.data.projects || []);
//         setShowExistingDetails(true);
//       } else {
//         setExistingProjects([]);
//         setShowExistingDetails(false);
//       }
//     } catch (err) {
//       console.error(err);
//       setExistingProjects([]);
//       setShowExistingDetails(false);
//     } finally {
//       setCheckingProjectId(false);
//     }
//   }, [API]);

//   useEffect(() => {
//     if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
//     debounceTimerRef.current = setTimeout(() => checkExistingProject(form.project_id), 600);
//     return () => clearTimeout(debounceTimerRef.current);
//   }, [form.project_id, checkExistingProject]);

//   // Auto-generate service number
//   useEffect(() => {
//     const generate = async () => {
//       const newService = await generateServiceNumber(form.project_type);
//       setForm(prev => ({ ...prev, service: newService }));
//     };
//     generate();
//   }, [form.project_type]);

//   // EditorJS - Safe Initialization
//   useEffect(() => {
//     const initEditor = async () => {
//       if (editorRef.current) return;

//       try {
//         const editor = new EditorJS({
//           holder: "editorjs",
//           autofocus: true,
//           tools: {
//             header: Header,
//             list: List,
//             paragraph: Paragraph,
//           },
//           async onChange(api) {
//             const data = await api.saver.save();
//             setForm(prev => ({ ...prev, description: JSON.stringify(data) }));
//           },
//         });
//         editorRef.current = editor;
//       } catch (err) {
//         console.error("EditorJS init error:", err);
//       }
//     };

//     // Small delay to ensure DOM is ready
//     const timer = setTimeout(initEditor, 100);

//     return () => {
//       clearTimeout(timer);
//       if (editorRef.current) {
//         editorRef.current.destroy();
//         editorRef.current = null;
//       }
//     };
//   }, []);

//   useEffect(() => setIsValid(validateForm()), [form]);

//   const showError = (key) => (touched[key] || submitted) && fieldErrors[key];

//   const handleFileChange = (e) => {
//     const selectedFiles = Array.from(e.target.files);
//     setForm(prev => ({ ...prev, attachments: [...prev.attachments, ...selectedFiles] }));

//     const newPreviews = selectedFiles.map(file => ({
//       name: file.name,
//       size: (file.size / 1024).toFixed(1) + " KB"
//     }));
//     setFilePreview(prev => [...prev, ...newPreviews]);
//   };

//   const removeFile = (index) => {
//     setForm(prev => ({
//       ...prev,
//       attachments: prev.attachments.filter((_, i) => i !== index)
//     }));
//     setFilePreview(prev => prev.filter((_, i) => i !== index));
//   };

//   const submit = async () => {
//     setSubmitted(true);
//     if (!validateForm()) {
//       showPopup("Please fix the highlighted errors", { type: "error" });
//       return;
//     }

//     setLoading(true);
//     try {
//       const payload = new FormData();
//       payload.append("project_id", form.project_id.trim());
//       payload.append("project_type", form.project_type);
//       payload.append("project_date", form.project_date || "");
//       payload.append("start_date", form.start_date || "");
//       payload.append("deadline", form.deadline || "");
//       payload.append("pickup_type", form.pickup_type);
//       payload.append("contact_person", form.contact_person.trim());
//       payload.append("phone", form.phone);
//       payload.append("address", form.address || "");
//       payload.append("country", form.country?.name || "");
//       payload.append("state", form.state?.name || "");
//       payload.append("city", form.city?.name || "");
//       payload.append("description", form.description || "");
//       payload.append("service", form.service);
//       payload.append("other_description", form.other_description || "");

//       form.attachments.forEach(file => payload.append("attachments", file));

//       await axios.post(`${API}/projects`, payload, {
//         headers: {
//           Authorization: `Bearer ${localStorage.getItem("token")}`,
//           "Content-Type": "multipart/form-data"
//         }
//       });

//       showPopup("Project created successfully", { type: "success" });
//       navigate("/project-list");
//     } catch (error) {
//       showPopup(error.response?.data?.detail || "Failed to create project.", { type: "error" });
//     } finally {
//       setLoading(false);
//     }
//   };

//   const renderInput = (label, key, type = "text", disabled = false) => {
//     const err = showError(key);
//     return (
//       <div className="space-y-1">
//         <label className="text-sm font-medium text-gray-600">
//           {label} {key !== "service" && <span className="text-red-500">*</span>}
//         </label>
//         <input
//           type={type}
//           value={form[key] || ""}
//           onChange={(e) => {
//             if (disabled) return;
//             let val = e.target.value;
//             if (key === "phone") val = val.replace(/[^+\d]/g, "").slice(0, 15);
//             setForm({ ...form, [key]: val });
//           }}
//           onBlur={() => !disabled && setTouched({ ...touched, [key]: true })}
//           className={`w-full px-3 py-2 rounded-lg border bg-gray-50 focus:ring-2
//             ${err ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-blue-500"}
//             ${disabled ? "bg-gray-100 cursor-not-allowed" : ""}`}
//           disabled={disabled || loading}
//           placeholder={key === "phone" ? "+91 9876543210" : ""}
//         />
//         {err && <p className="text-red-500 text-xs">{err}</p>}
//       </div>
//     );
//   };

//   return (
//     <div className="min-h-screen p-6 relative z-10 bg-transparent">
//       <div className="max-w-5xl mx-auto space-y-6">
//         <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-6 shadow">
//           <h2 className="text-2xl font-semibold">Create New Project</h2>
//         </div>

//         <div className="bg-white rounded-2xl shadow p-6 space-y-6">
//           <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
//             {renderInput("Service Number", "service", "text", true)}
//             {renderInput("Project Title", "project_id")}

//             <div>
//               <label className="text-sm font-medium text-gray-600">
//                 Project Type <span className="text-red-500">*</span>
//               </label>
//               <select
//                 value={form.project_type}
//                 onChange={(e) => setForm({ ...form, project_type: e.target.value })}
//                 className="w-full px-3 py-2 rounded-lg border bg-gray-50 focus:ring-2 focus:ring-blue-500"
//                 disabled={loading}
//               >
//                 <option value="test">Field Test</option>
//                 <option value="retest">Retest</option>
//                 <option value="other">Other</option>
//               </select>
//             </div>

//             {form.project_type === "other" && (
//               <div className="md:col-span-2">
//                 <label className="text-sm font-medium text-gray-600">
//                   Other Description <span className="text-red-500">*</span>
//                 </label>
//                 <textarea
//                   value={form.other_description}
//                   onChange={(e) => setForm({ ...form, other_description: e.target.value })}
//                   placeholder="Please describe the nature of this project..."
//                   className="w-full px-3 py-3 rounded-lg border bg-gray-50 focus:ring-2 focus:ring-blue-500"
//                   rows={4}
//                   disabled={loading}
//                 />
//                 {showError("other_description") && (
//                   <p className="text-red-500 text-xs mt-1">{fieldErrors.other_description}</p>
//                 )}
//               </div>
//             )}

//             {renderInput("Project Date", "project_date", "date")}
//             {renderInput("Start Date", "start_date", "date")}
//             {renderInput("Deadline", "deadline", "date")}

//             <div>
//               <label className="text-sm font-medium text-gray-600">Country <span className="text-red-500">*</span></label>
//               <CountrySelect
//                 onChange={(country) => setForm({ ...form, country, city: null })}
//                 placeHolder="Select Country"
//                 disabled={loading}
//               />
//               {showError("country") && <p className="text-red-500 text-xs">{fieldErrors.country}</p>}
//             </div>

//             <div className="space-y-1">
//               <label className="text-sm font-medium text-gray-600">City (Optional)</label>
//               <input
//                 type="text"
//                 placeholder="Enter City"
//                 value={form.city?.name || ""}
//                 onChange={(e) => setForm({ ...form, city: e.target.value ? { name: e.target.value } : null })}
//                 className="w-full px-3 py-2 rounded-lg border bg-gray-50 focus:ring-2 focus:ring-blue-500"
//                 disabled={!form.country || loading}
//               />
//             </div>

//             <div>
//               <label className="text-sm font-medium text-gray-600">Pickup Type</label>
//               <select
//                 value={form.pickup_type}
//                 onChange={(e) => setForm({ ...form, pickup_type: e.target.value })}
//                 className="w-full px-3 py-2 rounded-lg border bg-gray-50"
//                 disabled={loading}
//               >
//                 <option value="hand">By Hand</option>
//                 <option value="courier">Courier</option>
//               </select>
//             </div>
//           </div>

//           <div className="grid grid-cols-1 md:grid-cols-2 gap-5 border-t pt-5">
//             {renderInput("Contact Person Name", "contact_person")}
//             {renderInput("Phone Number", "phone")}
//           </div>

//           <div className="md:col-span-2">
//             <label className="text-sm font-medium text-gray-600">
//               Address <span className="text-red-500">*</span>
//             </label>
//             <textarea
//               value={form.address}
//               onChange={(e) => setForm({ ...form, address: e.target.value })}
//               className="w-full px-3 py-2 rounded-lg border bg-gray-50"
//               rows={3}
//               disabled={loading}
//             />
//             {showError("address") && <p className="text-red-500 text-xs">{fieldErrors.address}</p>}
//           </div>

//           {/* Description Editor - Guaranteed to exist */}
//           <div className="bg-white rounded-2xl shadow p-6 mt-6">
//             <label className="text-sm font-medium text-gray-600 block mb-2">
//               Description <span className="text-red-500">*</span>
//             </label>
//             <div id="editorjs" className="border rounded-lg bg-white p-4 min-h-[220px]"></div>
//           </div>

//           {/* Attachments */}
//           <div className="bg-white rounded-2xl shadow p-6">
//             <label className="text-sm font-medium text-gray-600 block mb-3 flex items-center gap-2">
//               <Upload className="w-5 h-5" />
//               Attachments (Multiple files allowed)
//             </label>
//             <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-blue-400 transition">
//               <Upload className="w-10 h-10 text-gray-400 mb-2" />
//               <span className="text-sm text-gray-600">Click to upload files</span>
//               <input type="file" multiple onChange={handleFileChange} className="hidden" disabled={loading} />
//             </label>

//             {filePreview.length > 0 && (
//               <div className="mt-4 space-y-2">
//                 {filePreview.map((file, index) => (
//                   <div key={index} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg border">
//                     <div className="flex items-center gap-3">
//                       <Upload className="w-5 h-5 text-blue-600" />
//                       <div>
//                         <p className="text-sm font-medium truncate max-w-xs">{file.name}</p>
//                         <p className="text-xs text-gray-500">{file.size}</p>
//                       </div>
//                     </div>
//                     <button onClick={() => removeFile(index)} className="text-red-500 hover:bg-red-100 p-1.5 rounded-full transition">
//                       <X className="w-5 h-5" />
//                     </button>
//                   </div>
//                 ))}
//               </div>
//             )}
//           </div>

//           <div className="bg-white rounded-2xl shadow p-4 flex justify-end">
//             <button
//               onClick={submit}
//               disabled={loading || !isValid}
//               className={`px-8 py-2.5 rounded-lg text-white transition
//                 ${loading || !isValid ? "bg-blue-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700"}`}
//             >
//               {loading ? "Creating Project..." : "Create Project"}
//             </button>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

// export default ProjectAdd;


import { useState, useEffect, useRef, useCallback } from "react";
import EditorJS from "@editorjs/editorjs";
import Header from "@editorjs/header";
import List from "@editorjs/list";
import Paragraph from "@editorjs/paragraph";
import axios from "axios";

import { CountrySelect, GetCountries } from "react-country-state-city";
import "react-country-state-city/dist/react-country-state-city.css";

import { usePopup } from "../utils/PopupContext";
import { useNavigate, useParams } from "react-router-dom";
import { CheckCircle, X, Upload, ChevronDown, ChevronUp, UserPlus } from "lucide-react";
import NewCustomerModal from "../components/NewCustomerModal";

function ProjectAdd() {
  const API = "/api";
  const today = new Date().toISOString().split("T")[0];

  const { showPopup } = usePopup();
  const navigate = useNavigate();
  // /edit-project/:pk -> the Super Admin edits an existing project (from the Project inbox)
  const { pk } = useParams();
  const isEdit = !!pk;
  const [editReady, setEditReady] = useState(!isEdit);
  const [existingDocs, setExistingDocs] = useState([]);   // documents already on the project
  const [removedDocs, setRemovedDocs] = useState([]);     // their stored paths, unlinked on save
  const [countryKey, setCountryKey] = useState(0);        // remounts the country picker once loaded
  const originalTitle = useRef("");
  const initialDescription = useRef(null);

  const [form, setForm] = useState({
    project_id: "",
    project_type: "test",
    project_date: today,
    start_date: "",
    deadline: "",
    total_days_assigned: "",
    pickup_type: "hand",
    contact_person: "",
    phone: "",
    address: "",
    country: null,
    state: null,
    city: null,
    description: "",
    attachments: [],
    other_description: "",
    service: "",
    hold_on_deadline: false,
  });

  const [loading, setLoading] = useState(false);
  // The Super Admin creates a project for a customer (picked below)
  const isAdmin = localStorage.getItem("role") === "superadmin";
  const [customers, setCustomers] = useState([]);
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isValid, setIsValid] = useState(false);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [filePreview, setFilePreview] = useState([]);

  const [existingProjects, setExistingProjects] = useState([]);
  const [checkingProjectId, setCheckingProjectId] = useState(false);
  const [showExistingDetails, setShowExistingDetails] = useState(false);

  const editorRef = useRef(null);
  const debounceTimerRef = useRef(null);

  // Financial Year
  const getFinancialYear = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    return month >= 4 
      ? `${year}-${(year + 1).toString().slice(2)}` 
      : `${year - 1}-${year.toString().slice(2)}`;
  };

  // Suggested number from the server (it sees every project; a customer only sees their own)
  const generateServiceNumber = async (type) => {
    const fy = getFinancialYear();
    const prefix = type === "test" ? "FT" : type === "retest" ? "RT" : "OT";
    try {
      const res = await axios.get(`${API}/service-number/next`, {
        params: { project_type: type },
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      return res.data.service;
    } catch (err) {
      console.error(err);
      return `TS/${fy}/${prefix}0001`;
    }
  };

  const validateForm = () => {
    const errors = {};
    if (isAdmin && !form.client_id) errors.client_id = "Please choose the customer";
    if (!form.service?.trim()) errors.service = "Service number is required";
    else if (form.service.trim().length > 100) errors.service = "Service number is too long (max 100 characters)";
    if (!form.project_id?.trim()) errors.project_id = "Project Title is required";
    if (!form.project_type) errors.project_type = "Project type is required";
    if (!form.country) errors.country = "Country is required";
    if (!form.contact_person?.trim()) errors.contact_person = "Contact person is required";
    if (!form.phone) errors.phone = "Phone number is required";
    else if (form.phone.trim().length > 20) errors.phone = "Phone number is too long (max 20 characters)";

    if (!form.address?.trim()) errors.address = "Address is required";

    if (form.project_type === "other" && !form.other_description?.trim()) {
      errors.other_description = "Other description is required";
    }

    if (!form.project_date) errors.project_date = "Project date is required";
    if (!form.start_date) errors.start_date = "Start date is required";
    if (!form.deadline) errors.deadline = "Deadline is required";
    else if (form.start_date && new Date(form.deadline) <= new Date(form.start_date))
      errors.deadline = "Deadline must be after start date";

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const checkExistingProject = useCallback(async (projectId) => {
    if (!projectId?.trim()) {
      setExistingProjects([]);
      setShowExistingDetails(false);
      return;
    }
    setCheckingProjectId(true);
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(
        `${API}/projects/check/${encodeURIComponent(projectId.trim())}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data?.exists) {
        setExistingProjects(res.data.projects || []);
        setShowExistingDetails(true);
      } else {
        setExistingProjects([]);
        setShowExistingDetails(false);
      }
    } catch (err) {
      console.error(err);
      setExistingProjects([]);
      setShowExistingDetails(false);
    } finally {
      setCheckingProjectId(false);
    }
  }, [API]);

  useEffect(() => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    // editing: the project's own title is not a duplicate
    if (isEdit && form.project_id.trim() === originalTitle.current) {
      setExistingProjects([]);
      setShowExistingDetails(false);
      return;
    }
    debounceTimerRef.current = setTimeout(() => checkExistingProject(form.project_id), 600);
    return () => clearTimeout(debounceTimerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.project_id, checkExistingProject]);

  // Editing: load the project as it was saved and fill the form
  useEffect(() => {
    if (!isEdit) return;
    const load = async () => {
      try {
        const res = await axios.get(`${API}/project-inbox/${pk}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        const p = res.data;
        let country = p.country ? { name: p.country } : null;
        if (p.country) {
          const all = await GetCountries().catch(() => []);
          const found = all.find((c) => c.name.toLowerCase() === p.country.toLowerCase());
          if (found) country = found;
        }
        originalTitle.current = p.project_id || "";
        initialDescription.current = p.description || null;
        setForm((prev) => ({
          ...prev,
          client_id: p.client_id ? String(p.client_id) : "",
          project_id: p.project_id || "",
          service: p.service || "",
          project_type: p.project_type || "test",
          other_description: p.other_description || "",
          project_date: p.project_date || "",
          start_date: p.start_date || "",
          deadline: p.deadline || "",
          hold_on_deadline: !!p.hold_on_deadline,
          total_days_assigned: p.total_days_assigned ?? "",
          pickup_type: p.pickup_type || "hand",
          contact_person: p.contact_person || "",
          phone: p.phone || "",
          address: p.address || "",
          country,
          state: p.state ? { name: p.state } : null,
          city: p.city ? { name: p.city } : null,
          description: p.description || "",
          attachments: [],
        }));
        setExistingDocs(p.documents || []);
        setCountryKey((k) => k + 1);
        setEditReady(true);
      } catch (err) {
        showPopup(err.response?.data?.detail || "Could not load the project", { type: "error" });
        navigate("/project-inbox");
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pk]);

  // Super Admin: load the customers to choose from
  useEffect(() => {
    if (!isAdmin) return;
    axios.get(`${API}/clients`, { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } })
      .then((res) => setCustomers((res.data || []).filter((c) => c.is_active !== false)))
      .catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-fill the service number; once the user types their own, keep it
  const serviceEdited = useRef(isEdit);   // editing keeps the project's own number
  useEffect(() => {
    if (serviceEdited.current) return;
    const generate = async () => {
      const newService = await generateServiceNumber(form.project_type);
      if (!serviceEdited.current) setForm(prev => ({ ...prev, service: newService }));
    };
    generate();
  }, [form.project_type]);

  // EditorJS - Safe Initialization (when editing, after the project is loaded)
  useEffect(() => {
    if (!editReady) return;
    const initEditor = async () => {
      if (editorRef.current) return;

      let data;
      if (initialDescription.current) {
        try { data = JSON.parse(initialDescription.current); } catch { data = undefined; }
      }
      try {
        const editor = new EditorJS({
          holder: "editorjs",
          autofocus: !isEdit,
          data,
          tools: {
            header: Header,
            list: List,
            paragraph: Paragraph,
          },
          async onChange(api) {
            const data = await api.saver.save();
            setForm(prev => ({ ...prev, description: JSON.stringify(data) }));
          },
        });
        editorRef.current = editor;
      } catch (err) {
        console.error("EditorJS init error:", err);
      }
    };

    // Small delay to ensure DOM is ready
    const timer = setTimeout(initEditor, 100);

    return () => {
      clearTimeout(timer);
      if (editorRef.current) {
        editorRef.current.destroy();
        editorRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editReady]);

  useEffect(() => setIsValid(validateForm()), [form]);

  // Fields that must be filled in (they get a red * and an error right under them)
  const REQUIRED = new Set([
    "client_id", "service", "project_id", "project_type", "other_description", "project_date", "start_date",
    "deadline", "country", "contact_person", "phone", "address",
  ]);
  const Star = () => <span className="text-red-500">*</span>;
  // Show the error as soon as the field was touched (typed in or left), or after Submit
  const showError = (key) => (touched[key] || submitted) && fieldErrors[key];
  const touch = (key) => setTouched((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  const ErrorText = ({ k }) =>
    showError(k) ? <p className="text-red-500 text-xs mt-1" data-field-error="true">{fieldErrors[k]}</p> : null;
  const borderFor = (key) =>
    showError(key) ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-blue-500";

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    setForm(prev => ({ ...prev, attachments: [...prev.attachments, ...selectedFiles] }));

    const newPreviews = selectedFiles.map(file => ({
      name: file.name,
      size: (file.size / 1024).toFixed(1) + " KB"
    }));
    setFilePreview(prev => [...prev, ...newPreviews]);
  };

  const removeFile = (index) => {
    setForm(prev => ({
      ...prev,
      attachments: prev.attachments.filter((_, i) => i !== index)
    }));
    setFilePreview(prev => prev.filter((_, i) => i !== index));
  };

  const submit = async () => {
    setSubmitted(true);
    if (!validateForm()) {
      showPopup("Please fix the highlighted errors", { type: "error" });
      // Bring the first error into view
      setTimeout(() => {
        const first = document.querySelector('[data-field-error="true"]');
        if (first) first.parentElement.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 50);
      return;
    }

    setLoading(true);
    try {
      const payload = new FormData();
      payload.append("project_id", form.project_id.trim());
      payload.append("project_type", form.project_type);
      payload.append("project_date", form.project_date || "");
      payload.append("start_date", form.start_date || "");
      payload.append("deadline", form.deadline || "");
      payload.append(
  "total_days_assigned",
  form.total_days_assigned || ""
);
      payload.append("pickup_type", form.pickup_type);
      payload.append("contact_person", form.contact_person.trim());
      payload.append("phone", form.phone);
      payload.append("address", form.address || "");
      payload.append("country", form.country?.name || "");
      payload.append("state", form.state?.name || "");
      payload.append("city", form.city?.name || "");
      payload.append("description", form.description || "");
      payload.append("service", form.service.trim());
      if (isAdmin) payload.append("client_id", form.client_id);
      if (isAdmin) payload.append("hold_on_deadline", form.hold_on_deadline ? "true" : "false");
      payload.append("other_description", form.other_description || "");

      form.attachments.forEach(file => payload.append("attachments", file));

      if (isEdit) {
        payload.append("remove_documents", JSON.stringify(removedDocs));
        await axios.put(`${API}/project-inbox/${pk}`, payload, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
            "Content-Type": "multipart/form-data"
          }
        });
        showPopup("Project updated", { type: "success" });
        window.dispatchEvent(new Event('project-created'));
        navigate("/project-inbox");
        return;
      }

      await axios.post(`${API}/projects`, payload, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
          "Content-Type": "multipart/form-data"
        }
      });

    // Replace your success block with this:
showPopup("Project created successfully", { type: "success" });

// Trigger refresh in TaskAssign if it's open
window.dispatchEvent(new Event('project-created'));

navigate(isAdmin ? "/project-inbox" : "/project-list");
    } catch (error) {
      showPopup(error.response?.data?.detail || (isEdit ? "Failed to save the project." : "Failed to create project."), { type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const renderInput = (label, key, type = "text", disabled = false) => {
    const err = showError(key);
    return (
      <div className="space-y-1">
        <label className="text-sm font-medium text-gray-600">
          {label} {REQUIRED.has(key) && <Star />}
        </label>
        <input
          type={type}
          value={form[key] || ""}
          onChange={(e) => {
            if (disabled) return;
            let val = e.target.value;
            if (key === "service") serviceEdited.current = true;
            setForm({ ...form, [key]: val });
            touch(key);
          }}
          onBlur={() => !disabled && touch(key)}
          className={`w-full px-3 py-2 rounded-lg border bg-gray-50 focus:ring-2
            ${err ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-blue-500"}
            ${disabled ? "bg-gray-100 cursor-not-allowed" : ""}`}
          disabled={disabled || loading}
          maxLength={key === "phone" ? 20 : undefined}
        />
        {err && <p className="text-red-500 text-xs mt-1" data-field-error="true">{err}</p>}
      </div>
    );
  };

  return (
    <div className="min-h-full p-1 sm:p-4 lg:p-6 relative z-10 bg-transparent">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-4 sm:p-6 shadow">
          <h2 className="text-2xl font-semibold">{isEdit ? `Edit Project: ${originalTitle.current}` : "Create New Project"}</h2>
          <p className="text-sm text-blue-50 mt-1">Fields marked with * are required.</p>
        </div>

        <div className="bg-white rounded-2xl shadow p-6 space-y-6">
          {isAdmin && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <label className="text-sm font-medium text-gray-700">
                  Customer <Star />
                </label>
                <button
                  type="button"
                  onClick={() => setShowNewCustomer(true)}
                  className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-900"
                  disabled={loading}
                >
                  <UserPlus size={16} /> New customer
                </button>
              </div>
              <select
                value={form.client_id || ""}
                onChange={(e) => { setForm({ ...form, client_id: e.target.value }); touch("client_id"); }}
                onBlur={() => touch("client_id")}
                className={`w-full px-3 py-2 rounded-lg border bg-white focus:ring-2 ${borderFor("client_id")}`}
                disabled={loading}
              >
                <option value="">Choose the customer</option>
                {customers.map((c) => (
                  <option key={c.client_id} value={c.client_id}>{c.client_name}</option>
                ))}
              </select>
              <ErrorText k="client_id" />
              <p className="text-xs text-gray-600">
                Choose an existing customer, or click "New customer" to add one.
              </p>
              <p className="text-xs text-amber-700">
                {isEdit
                  ? "You are editing this project. Tasks already assigned on it keep working, also if you change the title."
                  : 'You are creating this project for the customer. It will be marked "Created by admin" and go to the Project inbox.'}
              </p>
            </div>
          )}
          {isAdmin && showNewCustomer && (
            <NewCustomerModal
              onClose={() => setShowNewCustomer(false)}
              onCreated={(client, contact) => {
                setCustomers((list) => [client, ...list.filter((c) => c.client_id !== client.client_id)]);
                // pick the new customer; fill contact details only if still empty
                setForm((prev) => ({
                  ...prev,
                  client_id: String(client.client_id),
                  contact_person: prev.contact_person || contact?.person_name || "",
                  phone: prev.phone || contact?.mobile_no || "",
                }));
                touch("client_id");
                setShowNewCustomer(false);
              }}
            />
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1">
              {renderInput("Service Number", "service")}
              <p className="text-xs text-gray-400">
                Filled in automatically. You can change it.
                {serviceEdited.current && (
                  <button
                    type="button"
                    className="ml-2 text-blue-600 hover:underline"
                    onClick={async () => {
                      serviceEdited.current = false;
                      const svc = await generateServiceNumber(form.project_type);
                      setForm(prev => ({ ...prev, service: svc }));
                    }}
                  >
                    Use automatic number
                  </button>
                )}
              </p>
            </div>
            {renderInput("Project Title", "project_id")}

            <div>
              <label className="text-sm font-medium text-gray-600">
                Project Type <Star />
              </label>
              <select
                value={form.project_type}
                onChange={(e) => { setForm({ ...form, project_type: e.target.value }); touch("project_type"); }}
                onBlur={() => touch("project_type")}
                className={`w-full px-3 py-2 rounded-lg border bg-gray-50 focus:ring-2 ${borderFor("project_type")}`}
                disabled={loading}
              >
                <option value="test">Field Test</option>
                <option value="retest">Retest</option>
                <option value="other">Other</option>
              </select>
              <ErrorText k="project_type" />
            </div>

            {form.project_type === "other" && (
              <div className="md:col-span-2">
                <label className="text-sm font-medium text-gray-600">
                  Other Description <Star />
                </label>
                <textarea
                  value={form.other_description}
                  onChange={(e) => { setForm({ ...form, other_description: e.target.value }); touch("other_description"); }}
                  onBlur={() => touch("other_description")}
                  placeholder="Please describe the nature of this project..."
                  className={`w-full px-3 py-3 rounded-lg border bg-gray-50 focus:ring-2 ${borderFor("other_description")}`}
                  rows={4}
                  disabled={loading}
                />
                <ErrorText k="other_description" />
              </div>
            )}

            {renderInput("Project Date", "project_date", "date")}
            {renderInput("Start Date", "start_date", "date")}
            <div>
              {renderInput("Deadline", "deadline", "date")}
              {isAdmin && (
                <label className="mt-2 flex items-start gap-2 text-sm text-gray-700 cursor-pointer" data-testid="hold-on-deadline">
                  <input type="checkbox" className="mt-0.5 h-4 w-4 accent-red-600"
                    checked={form.hold_on_deadline}
                    onChange={(e) => setForm({ ...form, hold_on_deadline: e.target.checked })} />
                  <span>
                    Put the project on hold when the deadline passes
                    <span className="block text-xs text-gray-500">
                      No work can be done after the deadline until the customer or the Super Admin sets a new one.
                    </span>
                  </span>
                </label>
              )}
            </div>
            {renderInput("Total Days Assigned", "total_days_assigned", "number")}

            <div>
              <label className="text-sm font-medium text-gray-600">Country <Star /></label>
              <div
                className={showError("country") ? "rounded-lg ring-1 ring-red-500" : ""}
                onBlur={() => touch("country")}
              >
                <CountrySelect
                  key={countryKey}
                  defaultValue={form.country?.id ? form.country : undefined}
                  onChange={(country) => { setForm({ ...form, country, city: null }); touch("country"); }}
                  placeHolder="Select Country"
                  disabled={loading}
                />
              </div>
              <ErrorText k="country" />
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-600">City (Optional)</label>
              <input
                type="text"
                placeholder="Enter City"
                value={form.city?.name || ""}
                onChange={(e) => setForm({ ...form, city: e.target.value ? { name: e.target.value } : null })}
                className="w-full px-3 py-2 rounded-lg border bg-gray-50 focus:ring-2 focus:ring-blue-500"
                disabled={!form.country || loading}
              />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-600">Pickup Type</label>
              <select
                value={form.pickup_type}
                onChange={(e) => setForm({ ...form, pickup_type: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border bg-gray-50"
                disabled={loading}
              >
                <option value="hand">By Hand</option>
                <option value="courier">Courier</option>
              </select>
              <p className="text-xs text-gray-500 mt-1">
                How will we get your device? By Hand: our engineer collects it from you. Courier: you send it to us by courier.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 border-t pt-5">
            {renderInput("Contact Person Name", "contact_person")}
            {renderInput("Phone Number", "phone")}
          </div>

          <div className="md:col-span-2">
            <label className="text-sm font-medium text-gray-600">
              Address <Star />
            </label>
            <textarea
              value={form.address}
              onChange={(e) => { setForm({ ...form, address: e.target.value }); touch("address"); }}
              onBlur={() => touch("address")}
              className={`w-full px-3 py-2 rounded-lg border bg-gray-50 focus:ring-2 ${borderFor("address")}`}
              rows={3}
              disabled={loading}
            />
            <ErrorText k="address" />
          </div>

          {/* Description Editor - Guaranteed to exist */}
          <div className="bg-white rounded-2xl shadow p-6 mt-6">
            <label className="text-sm font-medium text-gray-600 block mb-2">
              Description 
            </label>
            <div id="editorjs" className="border rounded-lg bg-white p-4 min-h-[220px]"></div>
          </div>

          {/* Attachments */}
          <div className="bg-white rounded-2xl shadow p-6">
            <label className="text-sm font-medium text-gray-600 block mb-3 flex items-center gap-2">
              <Upload className="w-5 h-5" />
              Attachments (Multiple files allowed)
            </label>
            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-blue-400 transition">
              <Upload className="w-10 h-10 text-gray-400 mb-2" />
              <span className="text-sm text-gray-600">Click to upload files</span>
              <input type="file" multiple onChange={handleFileChange} className="hidden" disabled={loading} />
            </label>

            {isEdit && existingDocs.length > 0 && (
              <div className="mb-4 space-y-2">
                <p className="text-xs font-medium text-gray-500">Documents already on this project</p>
                {existingDocs.map((d) => {
                  const removed = removedDocs.includes(d.path);
                  return (
                    <div key={d.path} className={`flex items-center justify-between p-3 rounded-lg border ${removed ? "bg-red-50 border-red-200" : "bg-gray-50"}`}>
                      <a href={d.url} target="_blank" rel="noreferrer"
                        className={`text-sm font-medium truncate max-w-xs ${removed ? "line-through text-gray-400" : "text-blue-700 hover:underline"}`}>
                        📎 {d.name}
                      </a>
                      {removed ? (
                        <button type="button" onClick={() => setRemovedDocs((l) => l.filter((x) => x !== d.path))}
                          className="text-xs text-blue-600 hover:underline">Undo</button>
                      ) : (
                        <button type="button" onClick={() => setRemovedDocs((l) => [...l, d.path])}
                          title="Remove from this project" className="text-red-500 hover:bg-red-100 p-1.5 rounded-full transition">
                          <X className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  );
                })}
                {removedDocs.length > 0 && (
                  <p className="text-xs text-red-600">Crossed-out documents are removed from the project when you save.</p>
                )}
              </div>
            )}

            {filePreview.length > 0 && (
              <div className="mt-4 space-y-2">
                {filePreview.map((file, index) => (
                  <div key={index} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg border">
                    <div className="flex items-center gap-3">
                      <Upload className="w-5 h-5 text-blue-600" />
                      <div>
                        <p className="text-sm font-medium truncate max-w-xs">{file.name}</p>
                        <p className="text-xs text-gray-500">{file.size}</p>
                      </div>
                    </div>
                    <button onClick={() => removeFile(index)} className="text-red-500 hover:bg-red-100 p-1.5 rounded-full transition">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl shadow p-4 flex justify-end">
            <button
              onClick={submit}
              disabled={loading}
              className={`px-8 py-2.5 rounded-lg text-white transition
                ${loading ? "bg-blue-400 cursor-not-allowed" : isValid ? "bg-blue-600 hover:bg-blue-700" : "bg-blue-400 hover:bg-blue-500"}`}
            >
              {isEdit
                ? (loading ? "Saving..." : "Save changes")
                : (loading ? "Creating Project..." : "Create Project")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProjectAdd;