import { useEffect, useState } from "react";
import axios from "axios";
import { usePopup } from "../utils/PopupContext"; // ✅ ADDED

function DepartmentList() {
  const [data, setData] = useState([]);
  const [editingDepartmentId, setEditingDepartmentId] = useState(null);
  const [permissions, setPermissions] = useState([]);

  const { showPopup, showConfirm } = usePopup(); // ✅ SAME AS USER

  const [form, setForm] = useState({
    department_name: "",
    description: "",
  });

  useEffect(() => {
    loadDepartments();
    fetchUserPermissions();
  }, []);

  const loadDepartments = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

    const res = await axios.get("/api/departments", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setData(res.data);
    } catch (error) {
      console.error("API Error:", error);

      if (error.response) {
        const status = error.response.status;

        if (status === 403) {
          showPopup("Permission denied", { type: "error" });
        } else if (status === 401) {
          showPopup("Please login again", { type: "error" });
        } else {
          showPopup(`Server error (${status})`, { type: "error" });
        }
      } else {
        showPopup("Cannot reach server", { type: "error" });
      }
    }
  };

  const fetchUserPermissions = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

    const res = await axios.get("/api/me", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setPermissions(res.data.permissions || []);
    } catch (error) {
      console.error("Failed to load permissions:", error);
    }
  };

  const canEdit = permissions.includes("department_edit");
  const canDelete = permissions.includes("department_delete");

  // ✅ DELETE WITH CONFIRM POPUP (SAME AS USER)
  const handleDelete = async (id) => {
    if (!canDelete) {
      showPopup("You don't have permission to delete departments.", { type: "error" });
      return;
    }

    showConfirm("Are you sure you want to delete this department?", async () => {
      try {
        const token = localStorage.getItem("token");

        await axios.delete(`/api/departments/${id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        setData(data.filter((d) => d.dept_id !== id));

        showPopup("Department deleted successfully", { type: "success" });

      } catch (error) {
        console.error("Delete Error:", error);
        showPopup("Failed to delete department", { type: "error" });
      }
    });
  };

  const handleEdit = (item) => {
    if (!canEdit) {
      showPopup("You don't have permission to edit departments.", { type: "error" });
      return;
    }

    setEditingDepartmentId(item.dept_id);
    setForm({
      department_name: item.department_name || "",
      description: item.description || "",
    });
  };

  const updateDepartment = async () => {
    if (!canEdit) return;

    if (!form.department_name.trim()) {
      showPopup("Department name is required", { type: "error" });
      return;
    }

    try {
      const token = localStorage.getItem("token");

      await axios.put(
        `/api/departments/${editingDepartmentId}`,
        {
          department_name: form.department_name,
          description: form.description,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setEditingDepartmentId(null);
      loadDepartments();

      showPopup("Department updated successfully", { type: "success" });

    } catch (error) {
      console.error("Update Error:", error);
      showPopup("Failed to update department", { type: "error" });
    }
  };

  return (
    <div className="bg-gray-200 min-h-full p-1 sm:p-4 lg:p-6">
      <div className="max-w-7xl mx-auto space-y-6">

        <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-4 sm:p-6 shadow">
          <h2 className="text-2xl font-semibold">Department List</h2>
          <p className="text-sm opacity-90 mt-1">
            Manage departments and their details
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">

              <thead className="bg-blue-50">
                <tr>
                  <th className="px-5 py-3 text-left">#</th>
                  <th className="px-5 py-3 text-left">Department</th>
                  <th className="px-5 py-3 text-left">Description</th>
                  <th className="px-5 py-3 text-center">Action</th>
                </tr>
              </thead>

              <tbody>
                {data.map((d, index) => (
                  <tr key={d.dept_id} className="border-t hover:bg-blue-50/40">

                    <td className="px-5 py-3">{index + 1}</td>

                    <td className="px-5 py-3 font-medium">
                      {d.department_name}
                    </td>

                    <td className="px-5 py-3">
                      {d.description || "-"}
                    </td>

                    <td className="px-5 py-3">
                      <div className="flex justify-center gap-2">

                        {canEdit && (
                          <button
                            onClick={() => handleEdit(d)}
                            className="min-w-[70px] px-3 py-1.5 text-xs rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                          >
                            Edit
                          </button>
                        )}

                        {canDelete && (
                          <button
                            onClick={() => handleDelete(d.dept_id)}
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

      {/* MODAL UNCHANGED */}
      {editingDepartmentId && (
        <div className="fixed inset-0 p-4 bg-black/40 backdrop-blur-sm flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6 space-y-4">

            <h2 className="text-xl font-semibold">Edit Department</h2>

            <input
              type="text"
              value={form.department_name}
              onChange={(e) =>
                setForm({ ...form, department_name: e.target.value })
              }
              className="w-full bg-gray-50 border px-3 py-2 rounded-lg"
            />

            <textarea
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              className="w-full bg-gray-50 border px-3 py-2 rounded-lg"
            />

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setEditingDepartmentId(null)}
                className="px-4 py-2 bg-gray-300 rounded-lg"
              >
                Cancel
              </button>

              <button
                onClick={updateDepartment}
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

export default DepartmentList;