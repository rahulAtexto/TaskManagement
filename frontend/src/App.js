import React, { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import AppLayout from "./layouts/AppLayout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import UserAdd from "./pages/UserAdd";
import UserList from "./pages/UserList";
import AddDepartment from "./pages/AddDepartment";
import DepartmentList from "./pages/DepartmentList";
import AddCity from "./pages/AddCity";
import CityList from "./pages/CityList";
import AddLocation from "./pages/AddLocation";
import LocationList from "./pages/LocationList";
import ClientAdd from "./pages/AddClient";
import ClientList from "./pages/ClientList";
import ClientDashboard from "./pages/ClientDashboard.jsx";
import AddProjects from "./pages/AddProjects.jsx";
import ProjectList from "./pages/ProjectList.jsx";
import ManageTask from "./pages/ManageTask.jsx";
import TaskAssign from "./pages/AssignTask.jsx";
import AddSubTask from "./pages/AddSubTask.jsx";
import SubTaskList from "./pages/SubTaskList.jsx";
import EngineerDashboard from "./pages/EngineerDashboard.jsx";
import PerformTask from "./pages/TaskPerform.jsx";
import CompletedTask from "./pages/CompletedTask.jsx";
import TaskAssignList from "./pages/TaskAssignList.jsx";
import ManageTaskList from "./pages/ManageTaskList.jsx";
import TaskReport from "./pages/TaskReport.jsx";
import SubtleBackground from "./components/SubtleBackground.jsx";
import Footer from "./components/Footer";
import Signup from "./pages/Signup.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import Signups from "./pages/Signups.jsx";
import CountryPricing from "./pages/CountryPricing.jsx";
import ProjectInbox from "./pages/ProjectInbox.jsx";
import CollectDevice from "./pages/CollectDevice.jsx";
import ProofReview from "./pages/ProofReview.jsx";
import TaskBoard from "./pages/TaskBoard.jsx";

import { PopupProvider } from "./utils/PopupContext";
import { LanguageProvider } from "./i18n";

// Roles: superadmin (top), member (Tionix member), engineer, client (customer)
const KNOWN_ROLES = ["superadmin", "member", "engineer", "client"];

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => !!localStorage.getItem("token"));
  const [role, setRole] = useState(() => localStorage.getItem("role") || null);
  const isSuper = role === "superadmin";
  const isStaff = role === "superadmin" || role === "member";

  // Clean invalid auth data (older logins used the role "user": log in again)
  useEffect(() => {
    const token = localStorage.getItem("token");
    const savedRole = localStorage.getItem("role");

    if (!token || !savedRole || !KNOWN_ROLES.includes(savedRole)) {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      setIsAuthenticated(false);
      setRole(null);
    }
  }, []);

  const handleSetAuth = (value) => {
    setIsAuthenticated(value);
    if (!value) {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      localStorage.removeItem("name");
    }
  };

  const handleSetRole = (newRole) => {
    const normalized = newRole?.toLowerCase() || null;
    setRole(normalized);
    if (normalized) {
      localStorage.setItem("role", normalized);
    } else {
      localStorage.removeItem("role");
    }
  };

  const getDefaultRoute = () => {
    if (role === "client") return "/client-dashboard";
    if (role === "engineer") return "/engineer-dashboard";
    return "/dashboard";
  };

  return (
    <LanguageProvider>
    <PopupProvider>
      <BrowserRouter>
        <Routes>
          {/* Public sign-up (stays pending until the Super Admin approves) */}
          <Route path="/signup/customer" element={<Signup kind="customer" />} />
          <Route path="/signup/engineer" element={<Signup kind="engineer" />} />

          {/* Forgot password / username (works for every role) */}
          <Route path="/forgot" element={<ForgotPassword />} />

          {/* Login Route */}
          <Route
            path="/login"
            element={
              isAuthenticated ? (
                <Navigate to={getDefaultRoute()} replace />
              ) : (
                <Login setAuth={handleSetAuth} setRole={handleSetRole} />
              )
            }
          />

          {/* Protected Routes */}
          <Route
            element={
              isAuthenticated ? (
                <AppLayout role={role} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          >
            <Route path="/" element={<Navigate to={getDefaultRoute()} replace />} />

            {/* Dashboards */}
            <Route
              path="/dashboard"
              element={isStaff ? <Dashboard /> : <Navigate to={getDefaultRoute()} replace />}
            />

            <Route
              path="/client-dashboard"
              element={role === "client" ? <ClientDashboard /> : <Navigate to={getDefaultRoute()} replace />}
            />

            <Route
              path="/engineer-dashboard"
              element={role === "engineer" ? <EngineerDashboard /> : <Navigate to={getDefaultRoute()} replace />}
            />

            {/* Client Routes */}
            {role === "client" && (
              <>
                <Route path="/add-project" element={<AddProjects />} />
                <Route path="/project-list" element={<ProjectList />} />
              </>
            )}

            {/* Engineer Routes (Add more as needed) */}
            {role === "engineer" && (
              <>
                <Route path="/perform-task/:taskId" element={<PerformTask />} />
                <Route path="/collect-device/:taskId" element={<CollectDevice />} />
                <Route path="/completed-task/:taskId" element={<CompletedTask />} />
              </>
            )}

            {/* Super Admin only */}
            {isSuper && (
              <>
                <Route path="/add-department" element={<AddDepartment />} />
                <Route path="/department-list" element={<DepartmentList />} />
                <Route path="/add-city" element={<AddCity />} />
                <Route path="/city-list" element={<CityList />} />
                <Route path="/add-location" element={<AddLocation />} />
                <Route path="/location-list" element={<LocationList />} />
                <Route path="/signups" element={<Signups />} />
                <Route path="/country-pricing" element={<CountryPricing />} />
                <Route path="/project-inbox" element={<ProjectInbox />} />
                <Route path="/create-project" element={<AddProjects />} />
                <Route path="/edit-project/:pk" element={<AddProjects />} />
              </>
            )}

            {/* Super Admin and Tionix members */}
            {isStaff && (
              <>
                <Route path="/user-list" element={<UserList />} />
                <Route path="/add-user" element={<UserAdd />} />
                <Route path="/add-client" element={<ClientAdd />} />
                <Route path="/client-list" element={<ClientList />} />
                <Route path="/proof-review" element={<ProofReview />} />
                <Route path="/task-board" element={<TaskBoard />} />
                <Route path="/task-assign" element={<TaskAssign />} />
                <Route path="/task-assign-list" element={<TaskAssignList />} />
                <Route path="/manage-task" element={<ManageTask />} />
                <Route path="/manage-task-list" element={<ManageTaskList />} />
                <Route path="/add-subtask" element={<AddSubTask />} />
                <Route path="/subtask-list" element={<SubTaskList />} />
                <Route path="/task-report" element={<TaskReport />} />
              </>
            )}

            <Route path="/logout" element={<Logout setAuth={handleSetAuth} setRole={handleSetRole} />} />

            {/* Catch all inside protected layout */}
            <Route path="*" element={<Navigate to={getDefaultRoute()} replace />} />
          </Route>

          {/* Global fallback */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </PopupProvider>
    </LanguageProvider>
  );
}

function Logout({ setAuth, setRole }) {
  React.useEffect(() => {
    setAuth(false);
    setRole(null);
  }, [setAuth, setRole]);

  return <Navigate to="/login" replace />;
}

export default App;