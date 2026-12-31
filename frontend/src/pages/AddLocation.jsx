import { useEffect, useState } from "react";
import axios from "axios";
import { usePopup } from "../utils/PopupContext"; // ✅ popup
import { useNavigate } from "react-router-dom"; // ✅ navigation

function AddLocation() {
  const { showPopup } = usePopup(); // ✅ popup hook
  const navigate = useNavigate();   // ✅ navigation hook

  const [form, setForm] = useState({
    location_name: "",
    description: "",
  });

  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(""); // kept (no UI change)

  useEffect(() => {
    fetchUserPermissions();
  }, []);

  const fetchUserPermissions = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

    const res = await axios.get("/api/me", {
        headers: { Authorization: `Bearer ${token}` },
      });

      setPermissions(res.data.permissions || []);
    } catch (err) {
      console.error("Failed to load permissions:", err);
    }
  };

  const canAdd = permissions.includes("location_add");

  const submit = async () => {
    setError("");
    setSuccess("");

    if (!canAdd) {
      setError("You don't have permission to add new locations.");
      return;
    }

    if (!form.location_name.trim()) {
      setError("Location name is required");
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setError("No authentication token found. Please login again.");
        return;
      }

      await axios.post(
        "/api/locations",
        {
          location_name: form.location_name.trim(),
          description: form.description.trim() || undefined,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      // ✅ SAME AS CITY
      showPopup("Location added successfully", "success");

      // reset form
      setForm({
        location_name: "",
        description: "",
      });

      // ✅ REDIRECT TO LOCATION LIST (MATCH YOUR LIST PAGE)
      navigate("/location-list");

    } catch (err) {
      console.error("Add location error:", err);

      if (err.response) {
        const status = err.response.status;
        let msg = "Failed to add location.";

        if (status === 403) {
          msg = "403 Forbidden – You don't have permission to add locations or token is invalid.";
        } else if (status === 401) {
          msg = "401 Unauthorized – Please login again.";
        } else if (status === 400) {
          const detail = err.response.data?.detail;
          if (typeof detail === "string") {
            msg = detail;
          } else if (Array.isArray(detail)) {
            msg = detail.map(e => e.msg || e.loc?.join(".")).filter(Boolean).join(", ");
          }
        } else {
          msg = `Server error (${status})`;
        }

        setError(msg);
      } else {
        setError("Network error – cannot reach the server");
      }
    } finally {
      setLoading(false);
    }
  };

  const renderInput = (label, key, type = "text", required = true) => (
    <div className="space-y-1">
      <label className="text-sm font-medium text-gray-600">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        type={type}
        value={form[key] || ""}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        className="w-full px-3 py-2 rounded-lg border bg-gray-50 border-gray-300 focus:ring-2 focus:ring-blue-500 transition"
        disabled={!canAdd}
      />
    </div>
  );

  return (
    <div className="bg-gray-200 min-h-full p-1 sm:p-4 lg:p-6">
      <div className="max-w-4xl mx-auto space-y-6">

        <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-4 sm:p-6 shadow">
          <h2 className="text-2xl font-semibold">Add Location</h2>
          <p className="text-sm opacity-90 mt-1">
            Fill required details to create a new location
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm">
            {error}
          </div>
        )}

        {/* kept as-is (no UI change) */}
        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 p-4 rounded-xl text-sm">
            {success}
          </div>
        )}

        {!canAdd && (
          <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-4 rounded-xl text-sm text-center">
            You don't have permission to add new locations.
          </div>
        )}

        <div className="bg-white rounded-2xl shadow p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            {renderInput("Location Name", "location_name")}

            <div className="space-y-1 md:col-span-2">
              <label className="text-sm font-medium text-gray-600">
                Description
              </label>
              <textarea
                rows={4}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border bg-gray-50 border-gray-300 focus:ring-2 focus:ring-blue-500 transition resize-none"
                disabled={!canAdd}
              />
            </div>

          </div>
        </div>

        <div className="bg-white rounded-2xl shadow p-4 flex justify-end items-center border-t">
          <button
            onClick={submit}
            disabled={loading || !canAdd}
            className={`px-8 py-2.5 rounded-lg font-medium shadow transition
              ${
                loading || !canAdd
                  ? "bg-blue-400 cursor-not-allowed text-white"
                  : "bg-blue-600 hover:bg-blue-700 hover:shadow-md text-white"
              }`}
          >
            {loading ? "Adding..." : "Add Location"}
          </button>
        </div>

      </div>
    </div>
  );
}

export default AddLocation;