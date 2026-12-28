// import { useEffect, useState, useMemo } from "react";
// import axios from "axios";
// import { usePopup } from "../utils/PopupContext";
// import { handleApiError } from "../utils/apiHandler";
// import { validateUserForm } from "../utils/validation";
// import { useNavigate } from "react-router-dom";

// function UserAdd() {
//   const { showPopup } = usePopup();
//   const navigate = useNavigate();
  
//   const token = localStorage.getItem("token");

//   const [form, setForm] = useState({
//     name: "",
//     user_id: "",
//     password: "",
//     confirm_password: "",
//     email: "",
//     mobile_number: "",
//     user_type: "user",
//     ft_test_rate_per_day: "",
//     retest_rate_per_day: "",
//     is_active: true
//   });

//   const [selectedPermissions, setSelectedPermissions] = useState([]);
//   const [userPermissions, setUserPermissions] = useState([]);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState("");
//   const [fieldErrors, setFieldErrors] = useState({});

//   // Updated permission modules (City, Department, and Location removed)
//   const permissionModules = [
//     { module: "User", permissions: ["user_add", "user_edit", "user_delete", "user_list"] },
//     { module: "Client", permissions: ["client_add", "client_edit", "client_delete", "client_list"] },
//     { module: "Sub Task", permissions: ["subtask_add", "subtask_edit", "subtask_delete", "subtask_list"] },
//     { module: "Task", permissions: ["task_assign", "task_manage"] }
//   ];

//   useEffect(() => {
//     if (Object.keys(fieldErrors).length > 0 || error) {
//       scrollToTop();
//     }
//   }, [fieldErrors, error]);

//   const canAdd = useMemo(() => 
//     userPermissions.includes("user_add"), 
//     [userPermissions]
//   );

//   useEffect(() => {
//     if (form.user_type === "engineer") {
//       setSelectedPermissions([]);
//     }
//   }, [form.user_type]);

//   useEffect(() => {
//     fetchUserPermissions();
//   }, [token]);

//   const fetchUserPermissions = async () => {
//     try {
//       if (!token) return;
//     const res = await axios.get("/api/me", {
//         headers: { Authorization: `Bearer ${token}` },
//       });
//       setUserPermissions(res.data.permissions || []);
//     } catch (err) {
//       console.error(err);
//     }
//   };

//   const togglePermission = (code) => {
//     setSelectedPermissions(prev =>
//       prev.includes(code) ? prev.filter(p => p !== code) : [...prev, code]
//     );
//   };

//   const submit = async () => {
//     setError("");
//     setFieldErrors({});

//     if (!canAdd) {
//       setError("You don't have permission to add users.");
//       scrollToTop();
//       return;
//     }

//     const validationError = validateUserForm(form, selectedPermissions);
//     if (validationError) {
//       setError(validationError);
//       scrollToTop();
//       return;
//     }

//     setLoading(true);

//     try {
//       const payload = {
//         name: form.name.trim(),
//         user_id: form.user_id.trim(),
//         password: form.password,
//         email: form.email.trim() || null,
//         mobile_number: form.mobile_number.trim() || null,
//         user_type: form.user_type,
//         ft_test_rate_per_day: form.user_type === "engineer" && form.ft_test_rate_per_day 
//           ? Number(form.ft_test_rate_per_day) 
//           : null,
//         retest_rate_per_day: form.user_type === "engineer" && form.retest_rate_per_day 
//           ? Number(form.retest_rate_per_day) 
//           : null,
//         is_active: form.is_active,
//         permissions: form.user_type === "engineer" ? [] : selectedPermissions
//       };

//       await axios.post("http://127.0.0.1:8000/api/users", payload, {
//         headers: { Authorization: `Bearer ${token}` }
//       });

//       showPopup("User added successfully", "success");

//       setForm({
//         name: "", user_id: "", password: "", confirm_password: "",
//         email: "", mobile_number: "", user_type: "user",
//         ft_test_rate_per_day: "", retest_rate_per_day: "", is_active: true
//       });
//       setSelectedPermissions([]);
//       navigate("/user-list");

//     } catch (err) {
//       console.error("FULL BACKEND ERROR:", err.response?.data);

//       let errorMessage = "Failed to create user";

//       const data = err.response?.data;
//       if (data?.detail) {
//         if (typeof data.detail === "string") {
//           errorMessage = data.detail;
//         } else if (Array.isArray(data.detail)) {
//           const newFieldErrors = {};

//           data.detail.forEach((item) => {
//             if (item.loc && item.msg) {
//               let field = item.loc[item.loc.length - 1];
//               let message = item.msg;

//               if (message.includes("uppercase")) {
//                 message = "Password must contain at least one uppercase letter";
//               } else if (message.includes("digit")) {
//                 message = "Password must contain at least one digit";
//               } else if (message.includes("at least 8")) {
//                 message = "Password must be at least 8 characters long";
//               } else if (message.includes("Passwords do not match")) {
//                 message = "Passwords do not match";
//                 field = "confirm_password";
//               } else if (message.includes("greater than 0") || message.includes("must be > 0")) {
//                 message = "Rate must be greater than 0";
//               } else if (message.includes("required")) {
//                 message = "This field is required";
//               }

//               newFieldErrors[field] = message;
//             }
//           });
//           setFieldErrors(newFieldErrors);
//         }
//       }

//       setError(errorMessage);
//       scrollToTop();
//     } finally {
//       setLoading(false);
//     }
//   };

//   const renderInput = (label, key, type = "text", required = true) => {
//     const errMsg = fieldErrors[key] || "";
//     return (
//       <div className="space-y-1">
//         <label className="text-sm font-medium text-gray-600">
//           {label} {required && <span className="text-red-500">*</span>}
//         </label>
//         <input
//           type={type}
//           value={form[key] || ""}
//           onChange={(e) => setForm({ ...form, [key]: e.target.value })}
//           className={`w-full px-3 py-2 rounded-lg border bg-gray-50 transition
//             ${errMsg ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-blue-500"}`}
//           disabled={!canAdd}
//         />
//         {errMsg && <p className="text-red-600 text-xs mt-1 font-medium">{errMsg}</p>}
//       </div>
//     );
//   };

//   const scrollToTop = () => {
//     window.scrollTo({
//       top: 0,
//       behavior: "smooth"
//     });
//   };

//   return (
// <div className="min-h-screen p-6 relative z-10">
//       <div className="max-w-5xl mx-auto space-y-6">

//         <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-6 shadow">
//           <h2 className="text-2xl font-semibold">Create User</h2>
//           <p className="text-sm opacity-90 mt-1">Fill all required fields to create a new user</p>
//         </div>

//         {/* Global Error */}
//         {error && (
//           <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm">
//             {error}
//           </div>
//         )}

//         {!canAdd && (
//           <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-4 rounded-xl text-sm text-center">
//             You don't have permission to add new users.
//           </div>
//         )}

//         <div className="bg-white rounded-2xl shadow p-6 space-y-6">
//           <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
//             {renderInput("Full Name", "name")}
//             {renderInput("User ID", "user_id")}
//             {renderInput("Email", "email", "email", false)}
//             {renderInput("Mobile Number", "mobile_number", "tel", false)}
//             {renderInput("Password", "password", "password")}
//             {renderInput("Confirm Password", "confirm_password", "password")}

//             <div className="md:col-span-2 text-xs text-gray-500 bg-blue-50 p-3 rounded-lg border border-blue-100">
//               <strong>Password Requirements:</strong> Minimum 8 characters, at least 1 uppercase letter and 1 number.
//             </div>

//             <div className="space-y-1">
//               <label className="text-sm font-medium text-gray-600">
//                 User Type <span className="text-red-500">*</span>
//               </label>
//               <select
//                 value={form.user_type}
//                 onChange={(e) => setForm({ ...form, user_type: e.target.value })}
//                 className="w-full px-3 py-2 rounded-lg border bg-gray-50 focus:ring-2 focus:ring-blue-500"
//                 disabled={!canAdd}
//               >
//                 <option value="user">User</option>
//                 <option value="engineer">Engineer</option>
//               </select>
//             </div>

//             {form.user_type === "engineer" && (
//               <>
//                 {renderInput("FT Rate / Day", "ft_test_rate_per_day", "number", false)}
//                 {renderInput("Retest Rate / Day", "retest_rate_per_day", "number", false)}
//               </>
//             )}
//           </div>
//         </div>

//         {/* Permissions Section - Only remaining modules */}
//         {form.user_type === "user" && (
//           <div className="bg-white rounded-2xl shadow p-6">
//             <h3 className="text-md font-semibold text-gray-700 mb-4">Permissions (At least one required)</h3>
//             <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
//               {permissionModules.map((module, index) => (
//                 <div key={index} className="border rounded-xl p-4 hover:shadow-md hover:border-blue-400 transition">
//                   <h4 className="text-sm font-semibold mb-2">{module.module}</h4>
//                   <div className="space-y-2">
//                     {module.permissions.map((perm, i) => (
//                       <label key={i} className="flex items-center gap-2 text-sm">
//                         <input
//                           type="checkbox"
//                           checked={selectedPermissions.includes(perm)}
//                           onChange={() => togglePermission(perm)}
//                           className="accent-blue-600"
//                           disabled={!canAdd}
//                         />
//                         {perm.split("_")[1]}
//                       </label>
//                     ))}
//                   </div>
//                 </div>
//               ))}
//             </div>
//           </div>
//         )}

//         <div className="bg-white rounded-2xl shadow p-4 flex justify-between items-center border-t">
//           <label className="flex items-center gap-2 text-sm text-gray-600">
//             <input
//               type="checkbox"
//               checked={form.is_active}
//               onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
//               className="accent-blue-600"
//               disabled={!canAdd}
//             />
//             Active User
//           </label>

//           <button
//             onClick={submit}
//             disabled={loading || !canAdd}
//             className={`px-8 py-2.5 rounded-lg font-medium shadow transition
//               ${loading || !canAdd ? "bg-blue-400 cursor-not-allowed text-white" : "bg-blue-600 hover:bg-blue-700 hover:shadow-md text-white"}`}
//           >
//             {loading ? "Creating User..." : "Create User"}
//           </button>
//         </div>
//       </div>
//     </div>
//   );
// }

// export default UserAdd;
import { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { usePopup } from "../utils/PopupContext";
import { validateUserForm } from "../utils/validation";
import { useNavigate } from "react-router-dom";
import PasswordInput from "../components/PasswordInput";
import { CountrySelect } from "react-country-state-city";
import "react-country-state-city/dist/react-country-state-city.css";

function UserAdd() {
  const { showPopup } = usePopup();
  const navigate = useNavigate();
  
  const token = localStorage.getItem("token");

  const [country, setCountry] = useState(null);       // {id, name, ...} from CountrySelect
  const [countryKey, setCountryKey] = useState(0);    // remount to clear it after saving
  // engineer rates: filled from the Super Admin's country pricing, still editable
  const [rateCurrency, setRateCurrency] = useState({ code: "", symbol: "" });
  const [priceNote, setPriceNote] = useState("");
  const [form, setForm] = useState({
    name: "",
    user_id: "",
    password: "",
    confirm_password: "",
    email: "",
    mobile_number: "",
    user_type: localStorage.getItem("role") === "member" ? "engineer" : "member",
    manager_id: "",
    ft_test_rate_per_day: "",
    retest_rate_per_day: "",
    is_active: true
  });

  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [userPermissions, setUserPermissions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  // Permissions the Super Admin can give a Tionix member.
  // A member only ever manages their own engineers and their own customers.
  const permissionModules = [
    { module: "User", permissions: ["user_add", "user_edit", "user_delete", "user_list"] },
    { module: "Client", permissions: ["client_add", "client_edit", "client_delete", "client_list"] },
    { module: "Sub Task", permissions: ["subtask_add", "subtask_edit", "subtask_delete", "subtask_list"] },
    { module: "Task", permissions: ["task_assign", "task_manage"] }
  ];
  const isMemberAdding = localStorage.getItem("role") === "member";
  const [members, setMembers] = useState([]);

  const canAdd = useMemo(() => 
    userPermissions.includes("user_add"), 
    [userPermissions]
  );

  useEffect(() => {
    if (form.user_type !== "engineer" || !country?.name) {
      setPriceNote("");
      return;
    }
    let cancelled = false;
    axios.get("/api/country-pricing", {
      params: { country: country.name },
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    }).then((res) => {
      if (cancelled) return;
      const p = (res.data || [])[0];
      if (p) {
        setForm((f) => ({ ...f, ft_test_rate_per_day: String(p.ft_test_rate), retest_rate_per_day: String(p.retest_rate) }));
        setRateCurrency({ code: p.currency, symbol: p.currency_symbol || "" });
        setPriceNote(`Rates filled in from the pricing for ${p.country}. You can change them for this engineer.`);
      } else {
        setRateCurrency({ code: country.currency || "", symbol: country.currency_symbol || "" });
        setPriceNote(`No pricing is set for ${country.name} yet. Please enter the rates.`);
      }
    }).catch(() => {
      if (!cancelled) setRateCurrency({ code: country.currency || "", symbol: country.currency_symbol || "" });
    });
    return () => { cancelled = true; };
  }, [country, form.user_type]);

  useEffect(() => {
    if (Object.keys(fieldErrors).length > 0 || error) {
      scrollToTop();
    }
  }, [fieldErrors, error]);

  useEffect(() => {
    if (form.user_type === "engineer") {
      setSelectedPermissions([]);
    }
  }, [form.user_type]);

  useEffect(() => {
    fetchUserPermissions();
    if (localStorage.getItem("role") === "superadmin") axios.get("/api/members", { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setMembers(res.data || []))
      .catch(() => setMembers([]));
  }, [token]);

  const fetchUserPermissions = async () => {
    try {
      if (!token) return;
    const res = await axios.get("/api/me", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUserPermissions(res.data.permissions || []);
    } catch (err) {
      console.error(err);
    }
  };

  const togglePermission = (code) => {
    setSelectedPermissions(prev =>
      prev.includes(code) ? prev.filter(p => p !== code) : [...prev, code]
    );
  };

  const submit = async () => {
    setError("");
    setFieldErrors({});

    if (!canAdd) {
      setError("You don't have permission to add users.");
      scrollToTop();
      return;
    }

    const validationError = validateUserForm(form, selectedPermissions);
    if (validationError) {
      setError(validationError);
      scrollToTop();
      return;
    }

    setLoading(true);

    try {
      const payload = {
        name: form.name.trim(),
        user_id: form.user_id.trim(),
        password: form.password,
        email: form.email.trim() || null,
        mobile_number: form.mobile_number || null,
        user_type: form.user_type,
        ft_test_rate_per_day: form.user_type === "engineer" && form.ft_test_rate_per_day 
          ? Number(form.ft_test_rate_per_day) 
          : null,
        retest_rate_per_day: form.user_type === "engineer" && form.retest_rate_per_day 
          ? Number(form.retest_rate_per_day) 
          : null,
        is_active: form.is_active,
        manager_id: form.user_type === "engineer" && form.manager_id ? Number(form.manager_id) : null,
        country: country?.name || null,
        rate_currency: form.user_type === "engineer" ? (rateCurrency.code || null) : null,
        rate_currency_symbol: form.user_type === "engineer" ? (rateCurrency.symbol || null) : null,
        permissions: form.user_type === "engineer" ? [] : selectedPermissions
      };

      await axios.post("/api/users", payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      showPopup("User added successfully", "success");

      setForm({
        name: "", user_id: "", password: "", confirm_password: "",
        email: "", mobile_number: "", user_type: isMemberAdding ? "engineer" : "member", manager_id: "",
        ft_test_rate_per_day: "", retest_rate_per_day: "", is_active: true
      });
      setSelectedPermissions([]);
      setCountry(null);
      setCountryKey((k) => k + 1);
      setRateCurrency({ code: "", symbol: "" });
      setPriceNote("");
      navigate("/user-list");

    } catch (err) {
      console.error("FULL BACKEND ERROR:", err.response?.data);

      let errorMessage = "Failed to create user";
      const data = err.response?.data;

      if (data?.detail) {
        if (typeof data.detail === "string") {
          errorMessage = data.detail;
        } else if (Array.isArray(data.detail)) {
          const newFieldErrors = {};
          data.detail.forEach((item) => {
            if (item.loc && item.msg) {
              let field = item.loc[item.loc.length - 1];
              let message = item.msg;

              if (message.includes("uppercase")) message = "Password must contain at least one uppercase letter";
              else if (message.includes("digit")) message = "Password must contain at least one digit";
              else if (message.includes("at least 8")) message = "Password must be at least 8 characters long";
              else if (message.includes("Passwords do not match")) {
                message = "Passwords do not match";
                field = "confirm_password";
              }

              newFieldErrors[field] = message;
            }
          });
          setFieldErrors(newFieldErrors);
        }
      }
      setError(errorMessage);
      scrollToTop();
    } finally {
      setLoading(false);
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const renderInput = (label, key, type = "text", required = true) => {
    const errMsg = fieldErrors[key] || "";
    return (
      <div className="space-y-1">
        <label className="text-sm font-medium text-gray-600">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
        {type === "password" ? (
          <PasswordInput
            value={form[key] || ""}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            className={`w-full px-3 py-2 rounded-lg border bg-gray-50 transition
              ${errMsg ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-blue-500"}`}
            disabled={!canAdd}
            autoComplete="new-password"
          />
        ) : (
          <input
            type={type}
            value={form[key] || ""}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            className={`w-full px-3 py-2 rounded-lg border bg-gray-50 transition
              ${errMsg ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-blue-500"}`}
            disabled={!canAdd}
          />
        )}
        {errMsg && <p className="text-red-600 text-xs mt-1 font-medium">{errMsg}</p>}
      </div>
    );
  };

  return (
    <div className="min-h-screen p-6 relative z-10">
      <div className="max-w-5xl mx-auto space-y-6">

        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-6 shadow">
          <h2 className="text-2xl font-semibold">Create User</h2>
          <p className="text-sm opacity-90 mt-1">Fill all required fields to create a new user</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm">
            {error}
          </div>
        )}

        {!canAdd && (
          <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-4 rounded-xl text-sm text-center">
            You don't have permission to add new users.
          </div>
        )}

        <div className="bg-white rounded-2xl shadow p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {renderInput("Full Name", "name")}
            {renderInput("User ID", "user_id")}
            {renderInput("Email", "email", "email", true)}

            {/* Custom Phone Input - No external library */}
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-600">
                Mobile Number <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                value={form.mobile_number}
                onChange={(e) => setForm({ ...form, mobile_number: e.target.value })}
                placeholder="Mobile Number"
                maxLength={20}
                className={`w-full px-3 py-2.5 rounded-lg border bg-gray-50 transition focus:ring-blue-500
                  ${fieldErrors.mobile_number ? "border-red-500" : "border-gray-300"}`}
                disabled={!canAdd}
              />
              {fieldErrors.mobile_number && (
                <p className="text-red-600 text-xs mt-1 font-medium">
                  {fieldErrors.mobile_number}
                </p>
              )}
            </div>

            {renderInput("Password", "password", "password")}
            {renderInput("Confirm Password", "confirm_password", "password")}

            <div className="md:col-span-2 text-xs text-gray-500 bg-blue-50 p-3 rounded-lg border border-blue-100">
              <strong>Password Requirements:</strong> Minimum 8 characters, at least 1 uppercase letter and 1 number.
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-600">
                User Type <span className="text-red-500">*</span>
              </label>
              <select
                value={form.user_type}
                onChange={(e) => setForm({ ...form, user_type: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border bg-gray-50 focus:ring-2 focus:ring-blue-500"
                disabled={!canAdd}
              >
                {!isMemberAdding && <option value="member">Tionix Member</option>}
                <option value="engineer">Engineer</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-600">Country</label>
              <CountrySelect
                key={countryKey}
                onChange={(c) => setCountry(c && c.name ? c : null)}
                placeHolder="Select Country"
                disabled={!canAdd}
              />
            </div>

            {form.user_type === "engineer" && (
              <>
                {!isMemberAdding && <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-600">
                    Works under (Tionix member) <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={form.manager_id}
                    onChange={(e) => setForm({ ...form, manager_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border bg-gray-50 focus:ring-2 focus:ring-blue-500"
                    disabled={!canAdd}
                  >
                    <option value="">Choose member</option>
                    {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>}
                {[["FT Rate / Day", "ft_test_rate_per_day"], ["Retest Rate / Day", "retest_rate_per_day"]].map(([label, key]) => (
                  <div key={key} className="space-y-1">
                    <label className="text-sm font-medium text-gray-600">{label}</label>
                    <div className="flex items-stretch">
                      <span title={rateCurrency.code || "Choose the country to set the currency"}
                        className="px-3 flex items-center justify-center min-w-[52px] rounded-l-lg border border-r-0 border-gray-300 bg-gray-100 text-sm font-semibold text-gray-700">
                        {rateCurrency.symbol || rateCurrency.code || "¤"}
                      </span>
                      <input
                        type="number" min="0" step="any"
                        value={form[key] || ""}
                        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                        className={`w-full px-3 py-2 rounded-r-lg border bg-gray-50 transition
                          ${fieldErrors[key] ? "border-red-500" : "border-gray-300 focus:ring-blue-500"}`}
                        disabled={!canAdd}
                      />
                    </div>
                    {rateCurrency.code && <p className="text-[11px] text-gray-500">{rateCurrency.code}</p>}
                    {fieldErrors[key] && <p className="text-xs text-red-600">{fieldErrors[key]}</p>}
                  </div>
                ))}
                {priceNote && (
                  <p className="md:col-span-2 text-xs text-blue-700 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">{priceNote}</p>
                )}
              </>
            )}
          </div>
        </div>

        {/* Permissions Section */}
        {form.user_type === "member" && (
          <div className="bg-white rounded-2xl shadow p-6">
            <h3 className="text-md font-semibold text-gray-700 mb-4">Permissions (Task Assign, Task Manage and lists are always on for members)</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {permissionModules.map((module, index) => (
                <div key={index} className="border rounded-xl p-4 hover:shadow-md hover:border-blue-400 transition">
                  <h4 className="text-sm font-semibold mb-2">{module.module}</h4>
                  <div className="space-y-2">
                    {module.permissions.map((perm, i) => (
                      <label key={i} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={selectedPermissions.includes(perm)}
                          onChange={() => togglePermission(perm)}
                          className="accent-blue-600"
                          disabled={!canAdd}
                        />
                        {perm.replace("_", " ").toUpperCase()}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Submit Section */}
        <div className="bg-white rounded-2xl shadow p-4 flex justify-between items-center border-t">
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              className="accent-blue-600"
              disabled={!canAdd}
            />
            Active User
          </label>

          <button
            onClick={submit}
            disabled={loading || !canAdd}
            className={`px-8 py-2.5 rounded-lg font-medium shadow transition text-white
              ${loading || !canAdd ? "bg-blue-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700"}`}
          >
            {loading ? "Creating User..." : "Create User"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default UserAdd;