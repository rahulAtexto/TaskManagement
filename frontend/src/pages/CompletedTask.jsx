import React, { useEffect, useState } from "react";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";

const CompletedTask = () => {
  const { taskId } = useParams();
  const navigate = useNavigate();

  const [task, setTask] = useState(null);
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem("token");

  const fetchData = async () => {
    try {
      const taskRes = await axios.get(
        `/api/tasks/${taskId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const historyRes = await axios.get(
        `/api/tasks/${taskId}/history`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setTask(taskRes.data);
      setHistory(historyRes.data);
    } catch (err) {
      alert("Error loading data");
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [taskId]);

  if (loading) return <div className="p-10 text-center">Loading...</div>;
  if (!task) return <div className="p-10 text-red-500">Task not found</div>;

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-5xl mx-auto space-y-6">

        {/* HEADER */}
        <div className="bg-white p-6 rounded-3xl shadow flex flex-wrap gap-3 justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">{task.project_id}</h1>
            <p className="text-green-600 text-lg">✅ Project Completed</p>
          </div>

          <button 
            onClick={() => navigate(-1)}
            className="px-5 py-2 bg-gray-200 rounded-xl"
          >
            ← Back
          </button>
        </div>

        {/* INFO */}
        <div className="bg-white p-4 sm:p-8 rounded-3xl overflow-x-auto shadow">
          <h2 className="text-2xl font-bold mb-6">
            Project Completion Info
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 mb-8">
            <div>
              <p>Started</p>
              <p>
                {history?.project_start_time
                  ? new Date(history.project_start_time).toLocaleString()
                  : "N/A"}
              </p>
            </div>

            <div>
              <p>Completed</p>
              <p>
                {history?.project_end_time
                  ? new Date(history.project_end_time).toLocaleString()
                  : "N/A"}
              </p>
            </div>
          </div>

          {/* TABLE */}
          <table className="w-full border">
            <thead>
              <tr>
                <th>Subtask</th>
                <th>Start</th>
                <th>End</th>
                <th>Remarks</th>
              </tr>
            </thead>

            <tbody>
              {history?.subtasks?.map((st, i) => (
                <tr key={i}>
                  <td>{st.name}</td>
                  <td>{new Date(st.start_time).toLocaleString()}</td>
                  <td>{new Date(st.end_time).toLocaleString()}</td>
                  <td>{st.remarks}</td>
                </tr>
              ))}
            </tbody>
          </table>

        </div>
      </div>
    </div>
  );
};

export default CompletedTask;