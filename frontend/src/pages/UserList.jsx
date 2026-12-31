// import { useEffect, useState } from "react";
// import axios from "axios";
// import { usePopup } from "../utils/PopupContext";

// function UserList() {
//   const [users, setUsers] = useState([]);
//   const [editingId, setEditingId] = useState(null);
//   const [permissions, setPermissions] = useState([]);
//   const { showPopup, showConfirm } = usePopup();

//   const [form, setForm] = useState({
//     name: "",
//     user_id: "",
//     email: "",
//     mobile_number: "",
//     user_type: "user",
//     ft_test_rate_per_day: "",
//     retest_rate_per_day: "",
//     is_active: true,
//   });

//   useEffect(() => {
//     loadUsers();
//     fetchCurrentUserPermissions();
//   }, []);

//   const loadUsers = async () => {
//     try {
//     const res = await axios.get("/api/users", {
//         headers: {
//           Authorization: `Bearer ${localStorage.getItem("token")}`,
//         },
//       });
//       setUsers(res.data);
//     } catch (err) {
//       console.error("Failed to load users", err);
//     }
//   };

//   const fetchCurrentUserPermissions = async () => {
//     try {
//     const res = await axios.get("/api/me", {
//         headers: {
//           Authorization: `Bearer ${localStorage.getItem("token")}`,
//         },
//       });
//       setPermissions(res.data.permissions || []);
//     } catch (err) {
//       console.error("Failed to fetch permissions", err);
//     }
//   };

//   const canEdit = permissions.includes("user_edit");
//   const canDelete = permissions.includes("user_delete");

//   const handleDelete = async (id) => {
//     if (!canDelete) return;

//     showConfirm("Are you sure you want to delete this user?", async () => {
//       try {
//         await axios.delete(`http://127.0.0.1:8000/api/users/${id}`, {
//           headers: {
//             Authorization: `Bearer ${localStorage.getItem("token")}`,
//           },
//         });

//         setUsers(users.filter((u) => u.id !== id));
//         showPopup("User deleted successfully", { type: "success" });
//       } catch (err) {
//         console.error("Delete failed", err);
//         showPopup("Failed to delete user", { type: "error" });
//       }
//     });
//   };
//   useEffect(() => {
//   if (form.user_type !== "engineer") {
//     setForm((prev) => ({
//       ...prev,
//       ft_test_rate_per_day: "",
//       retest_rate_per_day: "",
//     }));
//   }
// }, [form.user_type]);

//   const handleEdit = (item) => {
//     if (!canEdit) return;

//     setEditingId(item.id);
//     setForm({
//       name: item.name || "",
//       user_id: item.user_id || "",
//       email: item.email || "",
//       mobile_number: item.mobile_number || "",
//       user_type: item.user_type || "user",
//       ft_test_rate_per_day: item.ft_test_rate_per_day || "",
//       retest_rate_per_day: item.retest_rate_per_day || "",
//       is_active: item.is_active ?? true,
//     });
//   };

//   const updateUser = async () => {
//     if (!canEdit) return;

//     try {
//       const payload = {
//         name: form.name?.trim(),
//         email: form.email?.trim() || null,
//         mobile_number: form.mobile_number?.trim() || null,
//         ft_test_rate_per_day:
//   form.user_type === "engineer" &&
//   form.ft_test_rate_per_day !== ""
//     ? Number(form.ft_test_rate_per_day)
//     : null,

// retest_rate_per_day:
//   form.user_type === "engineer" &&
//   form.retest_rate_per_day !== ""
//     ? Number(form.retest_rate_per_day)
//     : null,
//         is_active: form.is_active,
//       };

//       await axios.put(
//         `http://127.0.0.1:8000/api/users/${editingId}`,
//         payload,
//         {
//           headers: {
//             Authorization: `Bearer ${localStorage.getItem("token")}`,
//           },
//         }
//       );

//       setEditingId(null);
//       loadUsers();
//       showPopup("User updated successfully", { type: "success" });
//     } catch (err) {
//       console.error("FULL ERROR:", err.response?.data);
//       showPopup(err.response?.data?.detail || "Failed to update user", {
//         type: "error",
//       });
//     }
//   };

//   return (
// <div className="min-h-screen p-6 relative z-10">
//       <div className="max-w-7xl mx-auto space-y-6">
//         <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-6 shadow">
//           <h2 className="text-2xl font-semibold">User List</h2>
//           <p className="text-sm opacity-90 mt-1">
//             Manage users and their details
//           </p>
//         </div>

//         <div className="bg-white rounded-2xl shadow overflow-hidden">
//           <div className="overflow-x-auto">
//             <table className="w-full text-sm">
//               <thead className="bg-blue-50">
//                 <tr>
//                   <th className="px-5 py-3">#</th>
//                   <th className="px-5 py-3">Name</th>
//                   <th className="px-5 py-3">Username</th>
//                   <th className="px-5 py-3">Email</th>
//                   <th className="px-5 py-3">Mobile</th>
//                   <th className="px-5 py-3">Type</th>
//                   <th className="px-5 py-3">FT</th>
//                   <th className="px-5 py-3">Retest</th>
//                   <th className="px-5 py-3">Status</th>
//                   <th className="px-5 py-3 text-center">Action</th>
//                 </tr>
//               </thead>

//               <tbody>
//                 {users.map((u, index) => (
//                   <tr key={u.id} className="border-t hover:bg-blue-50/40">
//                     <td className="px-5 py-3">{index + 1}</td>
//                     <td className="px-5 py-3 font-medium">{u.name}</td>
//                     <td className="px-5 py-3">{u.user_id}</td>
//                     <td className="px-5 py-3">{u.email || "-"}</td>
//                     <td className="px-5 py-3">{u.mobile_number || "-"}</td>

//                     <td className="px-5 py-3">
//                       <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-xs">
//                         {u.user_type}
//                       </span>
//                     </td>

//                     <td className="px-5 py-3">₹ {u.ft_test_rate_per_day || 0}</td>
//                     <td className="px-5 py-3">₹ {u.retest_rate_per_day || 0}</td>

//                     <td className="px-5 py-3">
//                       <span
//                         className={`px-2 py-1 text-xs rounded-full ${
//                           u.is_active
//                             ? "bg-green-100 text-green-700"
//                             : "bg-red-100 text-red-600"
//                         }`}
//                       >
//                         {u.is_active ? "Active" : "Inactive"}
//                       </span>
//                     </td>

//                     <td className="px-5 py-3">
//                       <div className="flex justify-center gap-2">
//                         {canEdit && (
//                           <button
//                             onClick={() => handleEdit(u)}
//                             className="min-w-[70px] px-3 py-1.5 text-xs rounded-lg bg-blue-600 text-white hover:bg-blue-700"
//                           >
//                             Edit
//                           </button>
//                         )}

//                         {canDelete && (
//                           <button
//                             onClick={() => handleDelete(u.id)}
//                             className="min-w-[70px] px-3 py-1.5 text-xs rounded-lg bg-red-500 text-white hover:bg-red-600"
//                           >
//                             Delete
//                           </button>
//                         )}
//                       </div>
//                     </td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         </div>
//       </div>

//       {editingId && (
//         <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center">
//           <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
//             <h2 className="text-xl font-semibold">Edit User</h2>

//             <input
//               type="text"
//               placeholder="Name"
//               value={form.name}
//               onChange={(e) => setForm({ ...form, name: e.target.value })}
//               className="w-full bg-gray-50 border px-3 py-2 rounded-lg"
//             />

//             <div className="bg-gray-100 px-3 py-2 rounded-lg text-sm">
//               {form.user_id}
//             </div>

//             <div className="bg-gray-100 px-3 py-2 rounded-lg text-sm">
//               {form.user_type}
//             </div>

//             <input
//               type="email"
//               placeholder="Email"
//               value={form.email}
//               onChange={(e) => setForm({ ...form, email: e.target.value })}
//               className="w-full bg-gray-50 border px-3 py-2 rounded-lg"
//             />

//             <input
//               type="tel"
//               placeholder="Mobile"
//               value={form.mobile_number}
//               onChange={(e) =>
//                 setForm({ ...form, mobile_number: e.target.value })
//               }
//               className="w-full bg-gray-50 border px-3 py-2 rounded-lg"
//             />

//             {form.user_type === "engineer" && (
//   <>
//     <input
//       type="number"
//       placeholder="FT Rate"
//       value={form.ft_test_rate_per_day}
//       onChange={(e) =>
//         setForm({ ...form, ft_test_rate_per_day: e.target.value })
//       }
//       className="w-full bg-gray-50 border px-3 py-2 rounded-lg"
//     />

//     <input
//       type="number"
//       placeholder="Retest Rate"
//       value={form.retest_rate_per_day}
//       onChange={(e) =>
//         setForm({ ...form, retest_rate_per_day: e.target.value })
//       }
//       className="w-full bg-gray-50 border px-3 py-2 rounded-lg"
//     />
//   </>
// )}

//             <label className="flex items-center gap-2">
//               <input
//                 type="checkbox"
//                 checked={form.is_active}
//                 onChange={(e) =>
//                   setForm({ ...form, is_active: e.target.checked })
//                 }
//               />
//               Active User
//             </label>

//             <div className="flex flex-col sm:flex-row justify-end gap-3">
//               <button
//                 onClick={() => setEditingId(null)}
//                 className="px-4 py-2 bg-gray-300 rounded-lg"
//               >
//                 Cancel
//               </button>

//               <button
//                 onClick={updateUser}
//                 className="px-5 py-2 bg-blue-600 text-white rounded-lg"
//               >
//                 Save Changes
//               </button>
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }

// export default UserList;
import { useEffect, useState } from "react";
import axios from "axios";
import { usePopup } from "../utils/PopupContext";
import { USD, isUsd, money } from "../utils/money";

// currency of an engineer's saved rates; rates saved without one are from the rupee days
const rateRow = (u) => (u.rate_currency
  ? { currency: u.rate_currency, currency_symbol: u.rate_currency_symbol }
  : { currency: "INR", currency_symbol: "₹" });
const hasOldRates = (u) => u.user_type === "engineer" && !isUsd(rateRow(u).currency)
  && !!(u.ft_test_rate_per_day || u.retest_rate_per_day);

function UserList() {
  const [users, setUsers] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [permissions, setPermissions] = useState([]);
  const { showPopup, showConfirm } = usePopup();

  const [form, setForm] = useState({
    name: "",
    user_id: "",
    email: "",
    mobile_number: "",
    user_type: "user",
    ft_test_rate_per_day: "",
    retest_rate_per_day: "",
    is_active: true,
  });

  const isSuper = localStorage.getItem("role") === "superadmin";
  const [members, setMembers] = useState([]);
  const [origManager, setOrigManager] = useState(null);

  useEffect(() => {
    loadUsers();
    fetchCurrentUserPermissions();
    if (isSuper) {
      axios.get("/api/members", { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } })
        .then((r) => setMembers(r.data || []))
        .catch(() => setMembers([]));
    }
  }, []);

  const loadUsers = async () => {
    try {
    const res = await axios.get("/api/users", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      setUsers(res.data);
    } catch (err) {
      console.error("Failed to load users", err);
    }
  };

  const fetchCurrentUserPermissions = async () => {
    try {
    const res = await axios.get("/api/me", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      setPermissions(res.data.permissions || []);
    } catch (err) {
      console.error("Failed to fetch permissions", err);
    }
  };

  const canEdit = permissions.includes("user_edit");
  const canDelete = permissions.includes("user_delete");

  const handleDelete = async (id) => {
    if (!canDelete) return;

    showConfirm("Are you sure you want to delete this user?", async () => {
      try {
        await axios.delete(`/api/users/${id}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });

        setUsers(users.filter((u) => u.id !== id));
        showPopup("User deleted successfully", { type: "success" });
      } catch (err) {
        console.error("Delete failed", err);
        showPopup("Failed to delete user", { type: "error" });
      }
    });
  };

  useEffect(() => {
    if (form.user_type !== "engineer") {
      setForm((prev) => ({
        ...prev,
        ft_test_rate_per_day: "",
        retest_rate_per_day: "",
      }));
    }
  }, [form.user_type]);

  const handleEdit = (item) => {
    if (!canEdit) return;

    setEditingId(item.id);
    setForm({
      name: item.name || "",
      user_id: item.user_id || "",
      email: item.email || "",
      mobile_number: item.mobile_number || "",
      user_type: item.user_type || "user",
      // rates in an old currency must be typed again in USD
      old_rates: hasOldRates(item)
        ? `${money(rateRow(item), item.ft_test_rate_per_day)} / ${money(rateRow(item), item.retest_rate_per_day)}` : "",
      ft_test_rate_per_day: hasOldRates(item) ? "" : item.ft_test_rate_per_day || "",
      retest_rate_per_day: hasOldRates(item) ? "" : item.retest_rate_per_day || "",
      is_active: item.is_active ?? true,
      manager_id: item.manager_id ? String(item.manager_id) : "",
    });
    setOrigManager(item.manager_id || null);
  };

  const updateUser = async () => {
    if (!canEdit) return;

    try {
      const payload = {
        name: form.name?.trim(),
        email: form.email?.trim() || null,
        mobile_number: form.mobile_number?.trim() || null,
        ft_test_rate_per_day: form.user_type === "engineer" && form.ft_test_rate_per_day !== ""
          ? Number(form.ft_test_rate_per_day)
          : null,
        retest_rate_per_day: form.user_type === "engineer" && form.retest_rate_per_day !== ""
          ? Number(form.retest_rate_per_day)
          : null,
        is_active: form.is_active,
      };
      if (payload.ft_test_rate_per_day || payload.retest_rate_per_day) payload.rate_currency = USD.code;
      if (isSuper && form.user_type === "engineer" && form.manager_id) {
        payload.manager_id = Number(form.manager_id);
      }

      await axios.put(
        `/api/users/${editingId}`,
        payload,
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );

      setEditingId(null);
      loadUsers();
      showPopup("User updated successfully", { type: "success" });
    } catch (err) {
      console.error("FULL ERROR:", err.response?.data);
      showPopup(err.response?.data?.detail || "Failed to update user", { type: "error" });
    }
  };

  return (
    <div className="min-h-full p-1 sm:p-4 lg:p-6 relative z-10">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-4 sm:p-6 shadow">
          <h2 className="text-2xl font-semibold">User List</h2>
          <p className="text-sm opacity-90 mt-1">Manage users and their details</p>
        </div>

        <div className="bg-white rounded-2xl shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-blue-50">
                <tr>
                  <th className="px-5 py-3">#</th>
                  <th className="px-5 py-3 text-left">Actions</th>   {/* ← Moved to front */}
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Username</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Mobile</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">FT Rate</th>
                  <th className="px-5 py-3">Retest Rate</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>

              <tbody>
                {users.map((u, index) => (
                  <tr key={u.id} className="border-t hover:bg-blue-50/40">
                    <td className="px-5 py-3 font-medium">{index + 1}</td>

                    {/* Action Buttons - Now in front */}
                    <td className="px-5 py-3">
                      <div className="flex gap-2">
                        {canEdit && (
                          <button
                            onClick={() => handleEdit(u)}
                            className="px-3 py-1.5 text-xs rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                          >
                            Edit
                          </button>
                        )}

                        {canDelete && (
                          <button
                            onClick={() => handleDelete(u.id)}
                            className="px-3 py-1.5 text-xs rounded-lg bg-red-500 text-white hover:bg-red-600"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="px-5 py-3 font-medium">{u.name}</td>
                    <td className="px-5 py-3">{u.user_id}</td>
                    <td className="px-5 py-3">{u.email || "-"}</td>
                    <td className="px-5 py-3">{u.mobile_number || "-"}</td>

                    <td className="px-5 py-3">
                      <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-xs">
                        {{ superadmin: "Super Admin", admin: "Super Admin", member: "Tionix Member", user: "Tionix Member", engineer: "Engineer" }[u.user_type] || u.user_type}
                      </span>
                    </td>

                    <td className="px-5 py-3 whitespace-nowrap">{u.user_type === "engineer" ? money(rateRow(u), u.ft_test_rate_per_day) : "-"}</td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      {u.user_type === "engineer" ? money(rateRow(u), u.retest_rate_per_day) : "-"}
                      {hasOldRates(u) && <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs">enter in USD</span>}
                    </td>

                    <td className="px-5 py-3">
                      <span
                        className={`px-2 py-1 text-xs rounded-full ${
                          u.is_active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"
                        }`}
                      >
                        {u.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {editingId && (
        <div className="fixed inset-0 p-4 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <h2 className="text-xl font-semibold">Edit User</h2>

            <input
              type="text"
              placeholder="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full bg-gray-50 border px-3 py-2 rounded-lg"
            />

            <div className="bg-gray-100 px-3 py-2 rounded-lg text-sm">
              {form.user_id}
            </div>

            <div className="bg-gray-100 px-3 py-2 rounded-lg text-sm">
              {form.user_type}
            </div>

            <input
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full bg-gray-50 border px-3 py-2 rounded-lg"
            />

            <input
              type="tel"
              placeholder="Mobile Number"
              maxLength={20}
              value={form.mobile_number}
              onChange={(e) => setForm({ ...form, mobile_number: e.target.value })}
              className="w-full bg-gray-50 border px-3 py-2 rounded-lg"
            />

            {form.user_type === "engineer" && (
              <>
                {form.old_rates && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    Rates are now in USD. Old rates: {form.old_rates}. Enter both rates in USD; until then this engineer cannot get new tasks.
                  </p>
                )}
                <div className="flex items-stretch">
                  <span className="px-3 flex items-center justify-center min-w-[48px] rounded-l-lg border border-r-0 bg-gray-100 text-sm font-semibold text-gray-700">
                    {USD.symbol}
                  </span>
                  <input
                    type="number"
                    placeholder="FT Rate / Day"
                    value={form.ft_test_rate_per_day}
                    onChange={(e) => setForm({ ...form, ft_test_rate_per_day: e.target.value })}
                    className="w-full bg-gray-50 border px-3 py-2 rounded-r-lg"
                  />
                </div>
                <div className="flex items-stretch">
                  <span className="px-3 flex items-center justify-center min-w-[48px] rounded-l-lg border border-r-0 bg-gray-100 text-sm font-semibold text-gray-700">
                    {USD.symbol}
                  </span>
                  <input
                    type="number"
                    placeholder="Retest Rate / Day"
                    value={form.retest_rate_per_day}
                    onChange={(e) => setForm({ ...form, retest_rate_per_day: e.target.value })}
                    className="w-full bg-gray-50 border px-3 py-2 rounded-r-lg"
                  />
                </div>
              </>
            )}

            {isSuper && form.user_type === "engineer" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Works under (Tionix member)</label>
                <select
                  value={form.manager_id || ""}
                  onChange={(e) => setForm({ ...form, manager_id: e.target.value })}
                  className="w-full bg-gray-50 border px-3 py-2 rounded-lg"
                >
                  <option value="">Choose member</option>
                  {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
                {origManager && form.manager_id && Number(form.manager_id) !== origManager && (
                  <p className="text-xs text-amber-700 mt-1">
                    New tasks will go to the new member. Tasks already assigned stay with the old member.
                  </p>
                )}
              </div>
            )}

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              />
              Active User
            </label>

            <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4">
              <button
                onClick={() => setEditingId(null)}
                className="px-5 py-2 bg-gray-300 rounded-lg hover:bg-gray-400"
              >
                Cancel
              </button>
              <button
                onClick={updateUser}
                className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserList;