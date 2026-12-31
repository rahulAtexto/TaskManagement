// import { useEffect, useState } from "react";
// import axios from "axios";

// function SubTaskList() {
//   const [data, setData] = useState([]);
//   const [permissions, setPermissions] = useState([]);
//   const [editingId, setEditingId] = useState(null);

//   const [testType, setTestType] = useState("");
//   const [subtask, setSubtask] = useState("");

//   useEffect(() => {
//     loadSubTasks();
//     fetchPermissions();
//   }, []);

//   // Load Subtasks
//   const loadSubTasks = async () => {
//     try {
//       const token = localStorage.getItem("token");

//     const res = await axios.get("/api/subtasks", {
//         headers: { Authorization: `Bearer ${token}` },
//       });

//       setData(res.data);
//     } catch (err) {
//       console.log("Error loading subtasks", err);
//     }
//   };

//   // Load permissions
//   const fetchPermissions = async () => {
//     try {
//       const token = localStorage.getItem("token");

//     const res = await axios.get("/api/me", {
//         headers: { Authorization: `Bearer ${token}` },
//       });

//       setPermissions(res.data.permissions || []);
//     } catch (err) {
//       console.log(err);
//     }
//   };

//   const canEdit = permissions.includes("subtask_edit");
//   const canDelete = permissions.includes("subtask_delete");

//   // DELETE
//   const handleDelete = async (id) => {
//     if (!canDelete) return alert("No permission");

//     if (!window.confirm("Delete this subtask?")) return;

//     try {
//       const token = localStorage.getItem("token");

//       axios.put(`http://127.0.0.1:8000/api/subtasks/delete/${id}`, {}, {
//   headers: { Authorization: `Bearer ${token}` }
// });
      

//       setData(data.filter((d) => d.id !== id));
//     } catch (err) {
//       alert("Delete failed");
//     }
//   };

//   // EDIT
//   const handleEdit = (item) => {
//     if (!canEdit) return alert("No permission");

//     setEditingId(item.id);
//     setTestType(item.test_type);
//     setSubtask(item.subtask_name);
//   };

//   // UPDATE
//   const updateSubTask = async () => {
//     if (!testType || !subtask) return alert("Fill all fields");

//     try {
//       const token = localStorage.getItem("token");

//       await axios.put(
//         `http://127.0.0.1:8000/api/subtasks/${editingId}`,
//         {
//           test_type: testType,
//           subtask_name: subtask,
//         },
//         {
//           headers: { Authorization: `Bearer ${token}` },
//         }
//       );

//       setEditingId(null);
//       loadSubTasks();
//     } catch (err) {
//       alert("Update failed");
//     }
//   };

//   return (
//     <div className="flex justify-center pt-8">
//       <div className="bg-white w-full max-w-3xl rounded-xl border shadow-sm">

//         <div className="px-6 py-4 border-b">
//           <h2 className="text-lg font-semibold">SubTask List</h2>
//         </div>

//         <table className="w-full text-sm">
//           <thead className="bg-gray-50">
//             <tr>
//               <th className="px-4 py-3">Sr</th>
//               <th className="px-4 py-3">Test Type</th>
//               <th className="px-4 py-3">SubTask</th>
//               <th className="px-4 py-3">Action</th>
//             </tr>
//           </thead>

//           <tbody>
//             {data.map((item, i) => (
//               <tr key={item.id} className="border-t">
//                 <td className="px-4 py-3">{i + 1}</td>
//                 <td className="px-4 py-3">{item.test_type}</td>
//                 <td className="px-4 py-3">{item.subtask_name}</td>

//                 <td className="px-4 py-3 space-x-2">
//                   {canEdit && (
//                     <button
//                       onClick={() => handleEdit(item)}
//                       className="bg-blue-600 text-white px-2 py-1 rounded text-xs"
//                     >
//                       Edit
//                     </button>
//                   )}

//                   {canDelete && (
//                     <button
//                       onClick={() => handleDelete(item.id)}
//                       className="bg-red-600 text-white px-2 py-1 rounded text-xs"
//                     >
//                       Delete
//                     </button>
//                   )}
//                 </td>
//               </tr>
//             ))}
//           </tbody>
//         </table>
//       </div>

//       {/* EDIT MODAL */}
//       {editingId && (
//         <div className="fixed inset-0 bg-black/40 flex justify-center items-center">
//           <div className="bg-white p-5 rounded w-80 space-y-3">

//             <h2 className="font-semibold">Edit SubTask</h2>

//             <select
//               value={testType}
//               onChange={(e) => setTestType(e.target.value)}
//               className="w-full p-2 border rounded"
//             >
//               <option value="">Select Type</option>
//               <option value="Field Test">Field Test</option>
//               <option value="ReTest">ReTest</option>
//             </select>

//             <input
//               value={subtask}
//               onChange={(e) => setSubtask(e.target.value)}
//               className="w-full p-2 border rounded"
//             />

//             <div className="flex justify-end gap-2">
//               <button
//                 onClick={() => setEditingId(null)}
//                 className="bg-gray-300 px-3 py-1 rounded"
//               >
//                 Cancel
//               </button>

//               <button
//                 onClick={updateSubTask}
//                 className="bg-green-600 text-white px-3 py-1 rounded"
//               >
//                 Save
//               </button>
//             </div>

//           </div>
//         </div>
//       )}
//     </div>
//   );
// }

// export default SubTaskList;
import { useEffect, useState } from "react";
import axios from "axios";
import { usePopup } from "../utils/PopupContext";

function SubTaskList() {
  const [data, setData] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [editingId, setEditingId] = useState(null);

  const [testType, setTestType] = useState("");
  const [subtask, setSubtask] = useState("");

  const { showPopup, showConfirm } = usePopup();

  useEffect(() => {
    loadSubTasks();
    fetchPermissions();
  }, []);

  // LOAD
  const loadSubTasks = async () => {
    try {
      const token = localStorage.getItem("token");

    const res = await axios.get("/api/subtasks", {
        headers: { Authorization: `Bearer ${token}` },
      });

      setData(res.data);
    } catch (err) {
      showPopup("Failed to load subtasks", { type: "error" });
    }
  };

  // PERMISSIONS
  const fetchPermissions = async () => {
    try {
      const token = localStorage.getItem("token");

    const res = await axios.get("/api/me", {
        headers: { Authorization: `Bearer ${token}` },
      });

      setPermissions(res.data.permissions || []);
    } catch (err) {
      console.log(err);
    }
  };

  const canEdit = permissions.includes("subtask_edit");
  const canDelete = permissions.includes("subtask_delete");

  // DELETE (POPUP CONFIRM)
  const handleDelete = (id) => {
  if (!canDelete) {
    showPopup("No permission to delete", { type: "error" });
    return;
  }

  showConfirm("Delete this subtask?", async () => {
    try {
      const token = localStorage.getItem("token");

      await axios.delete(
        `/api/subtasks/${id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setData((prev) => prev.filter((d) => d.id !== id));

      showPopup("Subtask deleted successfully", { type: "success" });

    } catch (err) {
      console.log("DELETE ERROR:", err.response?.data || err);
      showPopup("Delete failed", { type: "error" });
    }
  });
};

  // EDIT
  const handleEdit = (item) => {
    if (!canEdit) {
      showPopup("No permission to edit", { type: "error" });
      return;
    }

    setEditingId(item.id);
    setTestType(item.test_type);
    setSubtask(item.subtask_name);
  };

  // UPDATE
  const updateSubTask = async () => {
    if (!testType || !subtask) {
      showPopup("Fill all fields", { type: "error" });
      return;
    }

    try {
      const token = localStorage.getItem("token");

      await axios.put(
        `/api/subtasks/${editingId}`,
        {
          test_type: testType,
          subtask_name: subtask,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setEditingId(null);
      loadSubTasks();

      showPopup("Subtask updated successfully", { type: "success" });
    } catch (err) {
      showPopup("Update failed", { type: "error" });
    }
  };

  return (
<div className="min-h-full p-1 sm:p-4 lg:p-6 relative z-10">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* HEADER */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-4 sm:p-6 shadow">
          <h2 className="text-2xl font-semibold">SubTask List</h2>
          <p className="text-sm opacity-90 mt-1">
            Manage subtasks and test types
          </p>
        </div>

        {/* TABLE */}
        <div className="bg-white rounded-2xl shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">

              <thead className="bg-blue-50">
                <tr>
                  <th className="px-5 py-3 text-left">#</th>
                  <th className="px-5 py-3 text-left">Test Type</th>
                  <th className="px-5 py-3 text-left">SubTask</th>
                  <th className="px-5 py-3 text-center">Action</th>
                </tr>
              </thead>

              <tbody>
                {data.map((item, index) => (
                  <tr
                    key={item.id}
                    className="border-t hover:bg-blue-50/40"
                  >
                    <td className="px-5 py-3">{index + 1}</td>

                    <td className="px-5 py-3 font-medium">
                      {item.test_type}
                    </td>

                    <td className="px-5 py-3">
                      {item.subtask_name}
                    </td>

                    <td className="px-5 py-3">
                      <div className="flex justify-center gap-2">

                        {canEdit && (
                          <button
                            onClick={() => handleEdit(item)}
                            className="min-w-[70px] px-3 py-1.5 text-xs rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                          >
                            Edit
                          </button>
                        )}

                        {canDelete && (
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="min-w-[70px] px-3 py-1.5 text-xs rounded-lg bg-red-500 text-white hover:bg-red-600"
                          >
                            Delete
                          </button>
                        )}

                        {!canEdit && !canDelete && (
                          <span className="text-gray-400 text-xs italic">
                            No permission
                          </span>
                        )}

                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        </div>

      </div>

      {/* EDIT MODAL */}
      {editingId && (
        <div className="fixed inset-0 p-4 bg-black/40 backdrop-blur-sm flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6 space-y-4">

            <h2 className="text-xl font-semibold">Edit SubTask</h2>

            <select
              value={testType}
              onChange={(e) => setTestType(e.target.value)}
              className="w-full p-2 border rounded"
            >
              <option value="">Select Type</option>
              <option value="Field Test">Field Test</option>
              <option value="ReTest">ReTest</option>
            </select>

            <input
              value={subtask}
              onChange={(e) => setSubtask(e.target.value)}
              className="w-full p-2 border rounded"
            />

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setEditingId(null)}
                className="px-4 py-2 bg-gray-300 rounded-lg"
              >
                Cancel
              </button>

              <button
                onClick={updateSubTask}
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

export default SubTaskList;