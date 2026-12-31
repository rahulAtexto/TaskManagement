import { useState } from "react";
import axios from "axios";
import { usePopup } from "../utils/PopupContext";
import { useNavigate } from "react-router-dom";
import SubtleBackground from "../components/SubtleBackground";

function AddSubTask() {
  const { showPopup } = usePopup();
  const navigate = useNavigate();

  const [testType, setTestType] = useState("");
  const [subtask, setSubtask] = useState("");
  const [category, setCategory] = useState("mobile testing");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setError("");

    if (!testType || !subtask.trim() || !category) {
      setError("All fields required");
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem("token");

      await axios.post(
        "/api/subtasks",
        { test_type: testType, subtask_name: subtask.trim(), category },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      showPopup("Subtask added successfully", "success");

      setTestType("");
      setSubtask("");
      setCategory("mobile testing");
      navigate("/subtask-list");
    } catch (err) {
      console.error(err);
      if (err.response) {
        const status = err.response.status;
        if (status === 401) setError("Unauthorized – Please login again.");
        else if (status === 403) setError("Forbidden – You don't have permission.");
        else if (status === 400) setError(err.response.data?.detail || "Invalid data");
        else setError(`Server error (${status})`);
      } else {
        setError("Network error – server not reachable");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <SubtleBackground />

      <div className="min-h-full p-1 sm:p-4 lg:p-6 relative z-10 bg-transparent">
      <div className="max-w-7xl mx-auto space-y-6">

          <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-4 sm:p-6 shadow">
            <h2 className="text-2xl font-semibold">Add SubTask</h2>
            <p className="text-sm opacity-90 mt-1">Create subtasks for test types</p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm">
              {error}
            </div>
          )}
<div className="bg-white rounded-2xl shadow-xl p-10 space-y-8">
<div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-600">Test Type <span className="text-red-500">*</span></label>
                <select value={testType} onChange={(e) => setTestType(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border bg-gray-50 border-gray-300 focus:ring-2 focus:ring-blue-500">
                  <option value="">Select Type</option>
                  <option value="Field Test">Field Test</option>
                  <option value="ReTest">ReTest</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-600">Category <span className="text-red-500">*</span></label>
                <select value={category} onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border bg-gray-50 border-gray-300 focus:ring-2 focus:ring-blue-500">
                  <option value="mobile testing">Mobile Testing</option>
                  <option value="mobile pick up">Mobile Pick Up</option>
                  <option value="mobile return">Mobile Return</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-600">SubTask Name <span className="text-red-500">*</span></label>
                <input type="text" placeholder="Enter SubTask" value={subtask}
                  onChange={(e) => setSubtask(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border bg-gray-50 border-gray-300 focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow p-4 flex justify-end items-center border-t">
            <button
              onClick={submit}
              disabled={loading}
              className={`px-8 py-2.5 rounded-lg font-medium shadow transition ${loading ? "bg-blue-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700"} text-white`}
            >
              {loading ? "Adding..." : "Add SubTask"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

export default AddSubTask;