import React, { useState, useMemo, useEffect } from "react";
import axios from "axios";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import { formatHours } from "../utils/duration";
import { money, currencyCode } from "../utils/money";

const BASE_URL = "/api";

function TaskReport() {
  const [tasks, setTasks] = useState([]);
  const [selectedTask, setSelectedTask] = useState(null);
  const [report, setReport] = useState(null);

  const [loadingTasks, setLoadingTasks] = useState(false);
  const [loadingReport, setLoadingReport] = useState(false);

  const [error, setError] = useState("");

  const token = localStorage.getItem("token");

  const authHeader = useMemo(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token]
  );

  useEffect(() => {
    fetchAllTasks();
  }, []);

  const fetchAllTasks = async () => {
    try {
      setLoadingTasks(true);
      setError("");
      const res = await axios.get(`${BASE_URL}/tasks`, authHeader);
      setTasks(res.data || []);
    } catch (err) {
      console.error(err);
      setError("Failed to load tasks");
    } finally {
      setLoadingTasks(false);
    }
  };

  const fetchReport = async (task) => {
    try {
      setSelectedTask(task);
      setLoadingReport(true);
      setError("");
      setReport(null);

      const res = await axios.get(`${BASE_URL}/tasks/${task.id}/report`, authHeader);
      console.log("Report Data:", res.data); // ← Debug: Check console
      setReport(res.data);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || "Failed to fetch report");
      setSelectedTask(null);
    } finally {
      setLoadingReport(false);
    }
  };

  const handleBack = () => {
    setSelectedTask(null);
    setReport(null);
    setError("");
  };

  // ==================== EXCEL GENERATOR ====================
  const generateExcel = (reportData, filename) => {
    if (!reportData) {
      alert("No report data available");
      return;
    }

    const workbook = XLSX.utils.book_new();

    // === SUMMARY SHEET ===
    const summaryData = [{
      "Task ID": reportData.task_id,
      "Project Title": reportData.project_name || "-",
      "Client Name": reportData.client_name || "-",
      "Engineer": reportData.engineer_name || "-",
      "Currency": currencyCode(reportData),
      "Daily Rate": reportData.test_rate || 0,
      "Time Worked": formatHours(reportData.total_working_hours, "0 min"),
      "Total Hours Worked (decimal)": reportData.total_working_hours || 0,
      "Billed Days": reportData.total_billed_days || 0,
      "Total Amount": reportData.total_amount || 0,
      "Start Time": reportData.overall_start_time || "-",
      "End Time": reportData.overall_end_time || "Running",
    }];

    // === SUBTASKS SHEET ===
    const subtasks = reportData.subtasks || [];
    console.log(`Subtasks count for export: ${subtasks.length}`); // Debug

    const subtaskData = subtasks.map((sub, index) => ({
      "Sr No": index + 1,
      "Subtask Name": sub.subtask_name || "-",
      "Start Time": sub.start_time || "-",
      "End Time": sub.end_time || "Running",
      "Duration": formatHours(sub.duration_hours),
      "Duration (decimal hours)": sub.duration_hours || 0,
      "Remarks": sub.remarks || "-",
    }));

    const summarySheet = XLSX.utils.json_to_sheet(summaryData);
    const subtaskSheet = XLSX.utils.json_to_sheet(subtaskData);

    XLSX.utils.book_append_sheet(workbook, summarySheet, "Task Summary");
    XLSX.utils.book_append_sheet(workbook, subtaskSheet, "Subtask Details");

    const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const fileData = new Blob([excelBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8",
    });

    saveAs(fileData, filename);
  };

  // Export All
  const exportAllTasks = async () => {
    try {
      const allTaskSummary = [];
      const allSubtasks = [];

      for (const task of tasks) {
        const res = await axios.get(`${BASE_URL}/tasks/${task.id}/report`, authHeader);
        const r = res.data;

        allTaskSummary.push({
          "Task ID": r.task_id,
          "Project Title": r.project_name || "-",
          "Client Name": r.client_name || "-",
          "Engineer": r.engineer_name || "-",
          "Currency": currencyCode(r),
          "Daily Rate": r.test_rate || 0,
          "Time Worked": formatHours(r.total_working_hours, "0 min"),
          "Total Hours (decimal)": r.total_working_hours || 0,
          "Billed Days": r.total_billed_days || 0,
          "Total Amount": r.total_amount || 0,
          "Start Time": r.overall_start_time || "-",
          "End Time": r.overall_end_time || "Running",
        });

        (r.subtasks || []).forEach((sub, index) => {
          allSubtasks.push({
            "Task ID": r.task_id,
            "Project": r.project_name || r.project_id,
            "Engineer": r.engineer_name || "-",
            "Subtask No": index + 1,
            "Subtask Name": sub.subtask_name || "-",
            "Start Time": sub.start_time || "-",
            "End Time": sub.end_time || "Running",
            "Duration": formatHours(sub.duration_hours),
            "Duration (decimal hours)": sub.duration_hours || 0,
            "Remarks": sub.remarks || "-",
          });
        });
      }

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(allTaskSummary), "Task Summary");
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(allSubtasks), "Subtask Details");

      const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
      const fileData = new Blob([excelBuffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8",
      });

      saveAs(fileData, `All_Task_Reports.xlsx`);
    } catch (err) {
      console.error(err);
      setError("Failed to export all tasks");
    }
  };

  const exportSingleTask = () => {
    if (!report) return;
    generateExcel(report, `Task_Report_${report.task_id}.xlsx`);
  };

  return (
<div className="min-h-full p-1 sm:p-4 lg:p-6 relative z-10">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* HEADER */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-4 sm:p-6 shadow">
          <div className="flex flex-wrap gap-3 justify-between items-center">
            <div>
              <h2 className="text-2xl font-semibold">Task Reports</h2>
              <p className="text-sm opacity-90 mt-1">Task execution and engineer performance reports</p>
            </div>

            <div className="flex gap-3">
              {!selectedTask && (
                <button onClick={exportAllTasks} className="bg-green-600 text-white px-5 py-2 rounded-xl font-medium hover:bg-green-700">
                  Export Everything
                </button>
              )}

              {selectedTask && (
                <>
                  <button onClick={exportSingleTask} className="bg-green-600 text-white px-5 py-2 rounded-xl font-medium hover:bg-green-700">
                    Export Excel
                  </button>
                  <button onClick={handleBack} className="bg-white text-blue-700 px-5 py-2 rounded-xl font-medium hover:bg-blue-50">
                    ← Back To List
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {error && <div className="bg-red-100 border border-red-300 text-red-700 px-5 py-4 rounded-2xl">{error}</div>}

        {/* TASK LIST */}
        {!selectedTask && (
          <div className="bg-white rounded-2xl shadow overflow-hidden">
            {/* ... same table as before ... */}
            <div className="px-6 py-5 border-b bg-blue-50 flex flex-wrap gap-3 justify-between items-center">
              <div>
                <h3 className="text-xl font-semibold text-gray-800">All Tasks</h3>
                <p className="text-sm text-gray-500 mt-1">Click any task to view detailed report</p>
              </div>
              <button onClick={fetchAllTasks} className="px-4 py-2 rounded-lg border bg-white hover:bg-gray-50 text-sm">Refresh</button>
            </div>

            {loadingTasks ? (
              <div className="p-20 text-center">Loading Tasks...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-blue-50">
                    <tr>
                      <th className="px-5 py-3 text-left">#</th>
                      <th className="px-5 py-3 text-left">Task ID</th>
                      <th className="px-5 py-3 text-left">Project</th>
                      <th className="px-5 py-3 text-left">Client</th>
                      <th className="px-5 py-3 text-left">Engineer</th>
                      <th className="px-5 py-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tasks.map((task, index) => (
                      <tr key={task.id} className="border-t hover:bg-blue-50/40">
                        <td className="px-5 py-3">{index + 1}</td>
                        <td className="px-5 py-3 font-semibold text-blue-700">#{task.id}</td>
                        <td className="px-5 py-3">{task.project_name || task.project_id}</td>
                        <td className="px-5 py-3">{task.client_name || "—"}</td>
                        <td className="px-5 py-3">{task.engineer_name}</td>
                        <td className="px-5 py-3 text-center">
                          <div className="flex justify-center gap-2">
                            <button onClick={() => fetchReport(task)} className="px-4 py-1.5 text-xs rounded-lg bg-blue-600 text-white hover:bg-blue-700">Open</button>
                            <button onClick={() => axios.get(`${BASE_URL}/tasks/${task.id}/report`, authHeader).then(res => generateExcel(res.data, `Task_Report_${task.id}.xlsx`))} className="px-4 py-1.5 text-xs rounded-lg bg-green-600 text-white hover:bg-green-700">Excel</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* REPORT VIEW */}
        {selectedTask && (
          <div className="bg-white rounded-2xl shadow p-6">
            {loadingReport ? (
              <div className="p-20 text-center">Loading Report...</div>
            ) : report ? (
              <>
                <h3 className="text-2xl font-semibold mb-6">Task Report #{report.task_id}</h3>

                {/* Summary Cards */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
                  <div className="bg-gray-50 p-4 rounded-xl">
                    <p className="text-xs text-gray-500">Project</p>
                    <p className="font-medium">{report.project_name}</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-xl">
                    <p className="text-xs text-gray-500">Engineer</p>
                    <p className="font-medium">{report.engineer_name}</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-xl">
                    <p className="text-xs text-gray-500">Time Worked</p>
                    <p className="font-medium">{formatHours(report.total_working_hours, "0 min")}</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-xl">
                    <p className="text-xs text-gray-500">Billed Days</p>
                    <p className="font-medium">{report.total_billed_days}</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-xl">
                    <p className="text-xs text-gray-500">Total Amount</p>
                    <p className="text-xl font-bold text-green-600">{money(report, report.total_amount)}</p>
                    <p className="text-[11px] text-gray-500">{currencyCode(report)} · {money(report, report.test_rate)} / day</p>
                  </div>
                </div>
                <p className="text-xs text-gray-500 -mt-6 mb-8">
                  1 day = 8 hours of work. Billed days = hours worked ÷ 8; amount = billed days × the engineer's daily rate.
                </p>

                {/* Subtasks */}
                <h4 className="text-lg font-semibold mb-3">Subtasks ({report.subtasks?.length || 0})</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="px-4 py-3 text-left">Sr</th>
                        <th className="px-4 py-3 text-left">Subtask Name</th>
                        <th className="px-4 py-3 text-left">Start</th>
                        <th className="px-4 py-3 text-left">End</th>
                        <th className="px-4 py-3 text-right">Time</th>
                        <th className="px-4 py-3 text-left">Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(report.subtasks || []).map((sub, i) => (
                        <tr key={i} className="border-t">
                          <td className="px-4 py-3">{i + 1}</td>
                          <td className="px-4 py-3">{sub.subtask_name}</td>
                          <td className="px-4 py-3">{sub.start_time}</td>
                          <td className="px-4 py-3">{sub.end_time || "Running"}</td>
                          <td className="px-4 py-3 text-right">{formatHours(sub.duration_hours)}</td>
                          <td className="px-4 py-3">{sub.remarks || "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}

export default TaskReport;