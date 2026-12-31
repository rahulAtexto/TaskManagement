// import { useEffect, useState } from "react";
// import axios from "axios";
// import { usePopup } from "../utils/PopupContext";

// function ClientList() {
//   const [clients, setClients] = useState([]);
//   const [editingClientId, setEditingClientId] = useState(null);
//   const [permissions, setPermissions] = useState([]);

//   const { showPopup, showConfirm } = usePopup();

//   const [form, setForm] = useState({
//     client_code: "",
//     client_name: "",
//     username: "",
//     address: "",
//     pincode: "",
//     city: "",
//     state: "",
//     country: "",
//   });

//   useEffect(() => {
//     loadClients();
//     fetchUserPermissions();
//   }, []);

//   // Load client list
//   const loadClients = async () => {
//     try {
//       const token = localStorage.getItem("token");
//       if (!token) {
//         console.warn("No token found in localStorage");
//         alert("Please login first");
//         return;
//       }

//     const res = await axios.get("/api/clients", {
//         headers: {
//           Authorization: `Bearer ${token}`,
//         },
//       });

//       setClients(res.data);
//     } catch (error) {
//       console.error("API Error (load clients):", error);

//       if (error.response) {
//         const status = error.response.status;
//         if (status === 403) {
//           alert("403 Forbidden – You may not have permission or your token is invalid/expired.");
//         } else if (status === 401) {
//           alert("401 Unauthorized – Please login again.");
//         } else {
//           alert(`Server error: ${status}`);
//         }
//       } else {
//         alert("Cannot reach the backend. Is the server running?");
//       }
//     }
//   };

//   // Fetch current user's permissions
//   const fetchUserPermissions = async () => {
//     try {
//       const token = localStorage.getItem("token");
//       if (!token) return;

//     const res = await axios.get("/api/me", {
//         headers: {
//           Authorization: `Bearer ${token}`,
//         },
//       });

//       setPermissions(res.data.permissions || []);
//     } catch (error) {
//       console.error("Failed to fetch permissions:", error);
//     }
//   };

//   const canEdit = permissions.includes("client_edit");
//   const canDelete = permissions.includes("client_delete");

//   // Handle Delete with confirmation
//   const handleDelete = async (id) => {
//     if (!canDelete) {
//       showPopup("You don't have permission to delete clients.", { type: "error" });
//       return;
//     }

//     showConfirm("Are you sure you want to delete this client?", async () => {
//       try {
//         const token = localStorage.getItem("token");
//         await axios.delete(`http://127.0.0.1:8000/api/clients/${id}`, {
//           headers: {
//             Authorization: `Bearer ${token}`,
//           },
//         });

//         setClients(clients.filter((c) => c.client_id !== id));
//         showPopup("Client deleted successfully", { type: "success" });
//       } catch (error) {
//         console.error("Delete Error:", error);
//         showPopup("Failed to delete client", { type: "error" });
//       }
//     });
//   };

//   // Handle Edit
//   const handleEdit = (item) => {
//     if (!canEdit) {
//       showPopup("You don't have permission to edit clients.", { type: "error" });
//       return;
//     }

//     setEditingClientId(item.client_id);

//     setForm({
//       client_code: item.client_code || "",
//       client_name: item.client_name || "",
//       username: item.username || "",
//       address: item.address || "",
//       pincode: item.pincode || "",
//       city: item.city || "",
//       state: item.state || "",
//       country: item.country || "",
//     });
//   };

//   // Update Client
//   const updateClient = async () => {
//     if (!canEdit) return;

//     if (!form.client_name.trim() || !form.client_code.trim()) {
//       showPopup("Client name and code are required", { type: "error" });
//       return;
//     }

//     try {
//       const token = localStorage.getItem("token");

//       await axios.put(
//         `http://127.0.0.1:8000/api/clients/${editingClientId}`,
//         form,
//         {
//           headers: {
//             Authorization: `Bearer ${token}`,
//           },
//         }
//       );

//       setEditingClientId(null);
//       loadClients();
//       showPopup("Client updated successfully", { type: "success" });
//     } catch (error) {
//       console.error("Update Error:", error);
//       showPopup("Failed to update client", { type: "error" });
//     }
//   };

//   const closeModal = () => {
//     setEditingClientId(null);
//   };

//   return (
//     <div className="bg-gray-200 min-h-screen p-6">
//       <div className="max-w-7xl mx-auto space-y-6">

//         {/* HEADER */}
//         <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-6 shadow">
//           <h2 className="text-2xl font-semibold">Client List</h2>
//           <p className="text-sm opacity-90 mt-1">
//             Manage clients and their details
//           </p>
//         </div>

//         {/* TABLE */}
//         <div className="bg-white rounded-2xl shadow overflow-hidden">
//           <div className="overflow-x-auto">
//             <table className="w-full text-sm">
//               <thead className="bg-blue-50">
//                 <tr>
//                   <th className="px-5 py-3 text-left">#</th>
//                   <th className="px-5 py-3 text-left">Code</th>
//                   <th className="px-5 py-3 text-left">Name</th>
//                   <th className="px-5 py-3 text-left">Username</th>
//                   <th className="px-5 py-3 text-left">Address</th>
//                   <th className="px-5 py-3 text-left">Pincode</th>
//                   <th className="px-5 py-3 text-left">City</th>
//                   <th className="px-5 py-3 text-left">State</th>
//                   <th className="px-5 py-3 text-left">Country</th>
//                   <th className="px-5 py-3 text-center">Action</th>
//                 </tr>
//               </thead>

//               <tbody>
//                 {clients.map((c, index) => (
//                   <tr key={c.client_id} className="border-t hover:bg-blue-50/40">
//                     <td className="px-5 py-3">{index + 1}</td>
//                     <td className="px-5 py-3">{c.client_code}</td>
//                     <td className="px-5 py-3 font-medium">{c.client_name}</td>
//                     <td className="px-5 py-3">{c.username || "-"}</td>
//                     <td className="px-5 py-3">{c.address || "-"}</td>
//                     <td className="px-5 py-3">{c.pincode || "-"}</td>
//                     <td className="px-5 py-3">{c.city || "-"}</td>
//                     <td className="px-5 py-3">{c.state || "-"}</td>
//                     <td className="px-5 py-3">{c.country || "-"}</td>

//                     <td className="px-5 py-3 text-center">
//                       <div className="flex justify-center gap-2">
//                         {canEdit && (
//                           <button
//                             onClick={() => handleEdit(c)}
//                             className="min-w-[70px] px-3 py-1.5 text-xs rounded-lg bg-blue-600 text-white hover:bg-blue-700"
//                           >
//                             Edit
//                           </button>
//                         )}

//                         {canDelete && (
//                           <button
//                             onClick={() => handleDelete(c.client_id)}
//                             className="min-w-[70px] px-3 py-1.5 text-xs rounded-lg bg-red-500 text-white hover:bg-red-600"
//                           >
//                             Delete
//                           </button>
//                         )}

//                         {!canEdit && !canDelete && (
//                           <span className="text-gray-400 text-xs italic">
//                             No permission
//                           </span>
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

//       {/* EDIT MODAL ONLY */}
//       {editingClientId && (
//         <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50">
//           <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 space-y-4">

//             <h2 className="text-xl font-semibold">Edit Client</h2>

//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//               <input
//                 type="text"
//                 placeholder="Client Code *"
//                 value={form.client_code}
//                 onChange={(e) => setForm({ ...form, client_code: e.target.value })}
//                 className="w-full bg-gray-50 border px-3 py-2 rounded-lg focus:outline-none focus:border-blue-500"
//               />

//               <input
//                 type="text"
//                 placeholder="Client Name *"
//                 value={form.client_name}
//                 onChange={(e) => setForm({ ...form, client_name: e.target.value })}
//                 className="w-full bg-gray-50 border px-3 py-2 rounded-lg focus:outline-none focus:border-blue-500"
//               />

//               <input
//                 type="text"
//                 placeholder="Username"
//                 value={form.username}
//                 onChange={(e) => setForm({ ...form, username: e.target.value })}
//                 className="w-full bg-gray-50 border px-3 py-2 rounded-lg focus:outline-none focus:border-blue-500"
//               />

//               <input
//                 type="text"
//                 placeholder="Pincode"
//                 value={form.pincode}
//                 onChange={(e) => setForm({ ...form, pincode: e.target.value })}
//                 className="w-full bg-gray-50 border px-3 py-2 rounded-lg focus:outline-none focus:border-blue-500"
//               />

//               <input
//                 type="text"
//                 placeholder="City"
//                 value={form.city}
//                 onChange={(e) => setForm({ ...form, city: e.target.value })}
//                 className="w-full bg-gray-50 border px-3 py-2 rounded-lg focus:outline-none focus:border-blue-500"
//               />

//               <input
//                 type="text"
//                 placeholder="State"
//                 value={form.state}
//                 onChange={(e) => setForm({ ...form, state: e.target.value })}
//                 className="w-full bg-gray-50 border px-3 py-2 rounded-lg focus:outline-none focus:border-blue-500"
//               />

//               <input
//                 type="text"
//                 placeholder="Country"
//                 value={form.country}
//                 onChange={(e) => setForm({ ...form, country: e.target.value })}
//                 className="w-full bg-gray-50 border px-3 py-2 rounded-lg focus:outline-none focus:border-blue-500"
//               />

//               <div className="md:col-span-2">
//                 <input
//                   type="text"
//                   placeholder="Address"
//                   value={form.address}
//                   onChange={(e) => setForm({ ...form, address: e.target.value })}
//                   className="w-full bg-gray-50 border px-3 py-2 rounded-lg focus:outline-none focus:border-blue-500"
//                 />
//               </div>
//             </div>

//             <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4">
//               <button
//                 onClick={closeModal}
//                 className="px-5 py-2 bg-gray-300 rounded-lg hover:bg-gray-400 transition"
//               >
//                 Cancel
//               </button>

//               <button
//                 onClick={updateClient}
//                 className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
//                 disabled={!form.client_name.trim() || !form.client_code.trim()}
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

// export default ClientList;
import { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { usePopup } from "../utils/PopupContext";
import { useNavigate } from "react-router-dom";

function ClientList() {
  const { showPopup, showConfirm } = usePopup();
  const navigate = useNavigate();

  const [clients, setClients] = useState([]);
  const [editingClientId, setEditingClientId] = useState(null);
  const [userPermissions, setUserPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    client_code: "",
    client_name: "",
    username: "",
    address: "",
    pincode: "",
    city: "",
    state: "",
    country: "",
  });

  const canList = useMemo(() => userPermissions.includes("client_list"), [userPermissions]);
  const canEdit = useMemo(() => userPermissions.includes("client_edit"), [userPermissions]);
  const canDelete = useMemo(() => userPermissions.includes("client_delete"), [userPermissions]);

  useEffect(() => {
    fetchUserPermissions();
  }, []);

  // Fetch permissions first
  const fetchUserPermissions = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setError("No authentication token found. Please login again.");
        setLoading(false);
        return;
      }

    const res = await axios.get("/api/me", {
        headers: { Authorization: `Bearer ${token}` },
      });

      const perms = res.data.permissions || [];
      setUserPermissions(perms);
      console.log("Fetched permissions:", perms); // Debug

      // Only load clients if user has client_list permission
      if (perms.includes("client_list")) {
        loadClients();
      } else {
        setError("You don't have permission to view client list.");
        setLoading(false);
      }
    } catch (err) {
      console.error("Failed to fetch permissions:", err);
      setError("Failed to load permissions. Please login again.");
      setLoading(false);
    }
  };

  // Load clients
  const loadClients = async () => {
    try {
      const token = localStorage.getItem("token");
    const res = await axios.get("/api/clients", {
        headers: { Authorization: `Bearer ${token}` },
      });

      setClients(res.data);
    } catch (error) {
      console.error("Load clients error:", error);

      if (error.response?.status === 403) {
        const detail = error.response.data?.detail || "";
        setError(detail || "You don't have permission to view clients.");
      } else if (error.response?.status === 401) {
        setError("Session expired. Please login again.");
      } else {
        setError("Failed to load clients. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle Edit
  const handleEdit = (client) => {
    if (!canEdit) {
      showPopup("You don't have permission to edit clients.", "error");
      return;
    }

    setEditingClientId(client.client_id);
    setForm({
      client_code: client.client_code || "",
      client_name: client.client_name || "",
      username: client.username || "",
      address: client.address || "",
      pincode: client.pincode || "",
      city: client.city || "",
      state: client.state || "",
      country: client.country || "",
    });
  };

  // Update Client
  const updateClient = async () => {
    if (!canEdit || !editingClientId) return;

    if (!form.client_name.trim()) {
      showPopup("Client name is required", "error");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      await axios.put(
        `http:api/clients/${editingClientId}`,
        form,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      showPopup("Client updated successfully", "success");
      setEditingClientId(null);
      loadClients(); // Refresh list
    } catch (error) {
      console.error("Update error:", error);
      showPopup("Failed to update client", "error");
    }
  };

  const handleDelete = async (id) => {
    if (!canDelete) {
      showPopup("You don't have permission to delete clients.", "error");
      return;
    }

    showConfirm("Are you sure you want to delete this client?", async () => {
      try {
        const token = localStorage.getItem("token");
        await axios.delete(`/api/clients/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        setClients(clients.filter((c) => c.client_id !== id));
        showPopup("Client deleted successfully", "success");
      } catch (error) {
        console.error("Delete error:", error);
        showPopup("Failed to delete client", "error");
      }
    });
  };

  const closeModal = () => {
    setEditingClientId(null);
  };

  if (loading) {
    return <div className="p-6 text-center">Loading clients...</div>;
  }

  return (
<div className="min-h-full p-1 sm:p-4 lg:p-6 relative z-10">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* HEADER */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-4 sm:p-6 shadow">
          <h2 className="text-2xl font-semibold">Client List</h2>
          <p className="text-sm opacity-90 mt-1">Manage all clients</p>
        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl">
            {error}
          </div>
        )}

        {/* TABLE */}
        {!error && (
          <div className="bg-white rounded-2xl shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-blue-50">
                  <tr>
                    <th className="px-5 py-3 text-left">#</th>
                    <th className="px-5 py-3 text-left">Code</th>
                    <th className="px-5 py-3 text-left">Name</th>
                    <th className="px-5 py-3 text-left">Username</th>
                    <th className="px-5 py-3 text-left">Address</th>
                    <th className="px-5 py-3 text-left">Pincode</th>
                    <th className="px-5 py-3 text-left">City</th>
                    <th className="px-5 py-3 text-left">State</th>
                    <th className="px-5 py-3 text-left">Country</th>
                    <th className="px-5 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map((c, index) => (
                    <tr key={c.client_id} className="border-t hover:bg-gray-50">
                      <td className="px-5 py-3">{index + 1}</td>
                      <td className="px-5 py-3 font-mono">{c.client_code}</td>
                      <td className="px-5 py-3 font-medium">{c.client_name}</td>
                      <td className="px-5 py-3">{c.username || "-"}</td>
                      <td className="px-5 py-3">{c.address || "-"}</td>
                      <td className="px-5 py-3">{c.pincode || "-"}</td>
                      <td className="px-5 py-3">{c.city || "-"}</td>
                      <td className="px-5 py-3">{c.state || "-"}</td>
                      <td className="px-5 py-3">{c.country || "-"}</td>

                      <td className="px-5 py-3 text-center">
                        <div className="flex justify-center gap-2">
                          {canEdit && (
                            <button
                              onClick={() => handleEdit(c)}
                              className="px-4 py-1.5 text-xs bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                            >
                              Edit
                            </button>
                          )}
                          {canDelete && (
                            <button
                              onClick={() => handleDelete(c.client_id)}
                              className="px-4 py-1.5 text-xs bg-red-500 text-white rounded-lg hover:bg-red-600"
                            >
                              Delete
                            </button>
                          )}
                          {!canEdit && !canDelete && (
                            <span className="text-gray-400 text-xs">No actions</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* EDIT MODAL */}
      {editingClientId && (
        <div className="fixed inset-0 p-4 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <h2 className="text-xl font-semibold">Edit Client</h2>

            <div className="grid grid-cols-1 gap-4">
              <input
                type="text"
                value={form.client_code}
                onChange={(e) => setForm({ ...form, client_code: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg bg-gray-50"
                placeholder="Client Code"
              />
              <input
                type="text"
                value={form.client_name}
                onChange={(e) => setForm({ ...form, client_name: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg bg-gray-50"
                placeholder="Client Name *"
              />
              <input
                type="text"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg bg-gray-50"
                placeholder="Username"
              />
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg bg-gray-50"
                placeholder="Address"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input type="text" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} className="w-full px-3 py-2 border rounded-lg bg-gray-50" placeholder="Pincode" />
                <input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full px-3 py-2 border rounded-lg bg-gray-50" placeholder="City" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input type="text" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="w-full px-3 py-2 border rounded-lg bg-gray-50" placeholder="State" />
                <input type="text" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="w-full px-3 py-2 border rounded-lg bg-gray-50" placeholder="Country" />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <button onClick={closeModal} className="px-5 py-2 bg-gray-300 rounded-lg hover:bg-gray-400">
                Cancel
              </button>
              <button
                onClick={updateClient}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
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

export default ClientList;