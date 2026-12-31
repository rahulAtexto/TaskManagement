import { useEffect, useState } from "react";
import axios from "axios";
import { usePopup } from "../utils/PopupContext";

function LocationList() {
  const [data, setData] = useState([]);
  const [editingLocationId, setEditingLocationId] = useState(null);
  const [permissions, setPermissions] = useState([]);

  const { showPopup, showConfirm } = usePopup(); // ✅ SAME AS USER

  const [form, setForm] = useState({
    location_name: "",
    description: "",
  });

  useEffect(() => {
    loadLocations();
    fetchUserPermissions();
  }, []);

  const loadLocations = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

    const res = await axios.get("/api/locations", {
        headers: { Authorization: `Bearer ${token}` },
      });

      setData(res.data);
    } catch (error) {
      console.error("API Error:", error);
      showPopup("Failed to load locations", { type: "error" });
    }
  };

  const fetchUserPermissions = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

    const res = await axios.get("/api/me", {
        headers: { Authorization: `Bearer ${token}` },
      });

      setPermissions(res.data.permissions || []);
    } catch (error) {
      console.error("Failed to fetch permissions:", error);
    }
  };

  const canEdit = permissions.includes("location_edit");
  const canDelete = permissions.includes("location_delete");

  // ✅ DELETE WITH CONFIRM POPUP (EXACT SAME AS USER)
  const handleDelete = async (id) => {
    if (!canDelete) return;

    showConfirm("Are you sure you want to delete this location?", async () => {
      try {
        await axios.delete(`/api/locations/${id}`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        );

        setData(data.filter((d) => d.loc_id !== id));

        // ✅ SUCCESS POPUP
        showPopup("Location deleted successfully", { type: "success" });

      } catch (error) {
        console.error("Delete failed:", error);

        // ✅ ERROR POPUP
        showPopup("Failed to delete location", { type: "error" });
      }
    });
  };

  const handleEdit = (item) => {
    if (!canEdit) return;

    setEditingLocationId(item.loc_id);
    setForm({
      location_name: item.location_name || "",
      description: item.description || "",
    });
  };

  const updateLocation = async () => {
    if (!canEdit) return;

    if (!form.location_name.trim()) {
      showPopup("Location name is required", { type: "error" });
      return;
    }

    try {
      const token = localStorage.getItem("token");

      await axios.put(
        `/api/locations/${editingLocationId}`,
        {
          location_name: form.location_name,
          description: form.description,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setEditingLocationId(null);
      loadLocations();

      showPopup("Location updated successfully", { type: "success" });

    } catch (error) {
      console.error("Update failed:", error);
      showPopup("Failed to update location", { type: "error" });
    }
  };

  return (
    <div className="bg-gray-200 min-h-full p-1 sm:p-4 lg:p-6">
      <div className="max-w-7xl mx-auto space-y-6">

        <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-4 sm:p-6 shadow">
          <h2 className="text-2xl font-semibold">Location List</h2>
          <p className="text-sm opacity-90 mt-1">
            Manage locations and their details
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">

              <thead className="bg-blue-50">
                <tr>
                  <th className="px-5 py-3 text-left">#</th>
                  <th className="px-5 py-3 text-left">Location</th>
                  <th className="px-5 py-3 text-left">Description</th>
                  <th className="px-5 py-3 text-center">Action</th>
                </tr>
              </thead>

              <tbody>
                {data.map((d, index) => (
                  <tr key={d.loc_id} className="border-t hover:bg-blue-50/40">

                    <td className="px-5 py-3">{index + 1}</td>

                    <td className="px-5 py-3 font-medium">
                      {d.location_name}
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
                            onClick={() => handleDelete(d.loc_id)}
                            className="min-w-[70px] px-3 py-1.5 text-xs rounded-lg bg-red-500 text-white hover:bg-red-600"
                          >
                            Delete
                          </button>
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

      {/* EDIT MODAL (UNCHANGED) */}
      {editingLocationId && (
        <div className="fixed inset-0 p-4 bg-black/40 backdrop-blur-sm flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6 space-y-4">

            <h2 className="text-xl font-semibold">Edit Location</h2>

            <input
              type="text"
              value={form.location_name}
              onChange={(e) =>
                setForm({ ...form, location_name: e.target.value })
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
                onClick={() => setEditingLocationId(null)}
                className="px-4 py-2 bg-gray-300 rounded-lg"
              >
                Cancel
              </button>

              <button
                onClick={updateLocation}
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

export default LocationList;