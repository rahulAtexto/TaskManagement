import { useState, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Footer from "../components/Footer";
import SubtleBackground from "../components/SubtleBackground";
import { isRedTheme } from "../utils/theme";

export default function AppLayout({ role }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const location = useLocation();

  const safeRole = role?.toLowerCase() || "user";
  const isClient = safeRole === "client";
  const isDashboardPage = isClient 
    ? location.pathname === "/client-dashboard" 
    : location.pathname === "/dashboard";

  // Red and white look for the Super Admin and the customer only
  const red = isRedTheme(safeRole);
  useEffect(() => {
    document.documentElement.classList.toggle("theme-red", red);
    return () => document.documentElement.classList.remove("theme-red");
  }, [red]);

  useEffect(() => {
    if (isDashboardPage) {
      setIsCollapsed(false);
    } else {
      setIsCollapsed(true);
    }
  }, [location.pathname, isClient]);

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden relative scrollbar-hidden">
      
      {/* Sidebar */}
      <Sidebar 
        isCollapsed={isCollapsed} 
        setIsCollapsed={setIsCollapsed} 
        role={safeRole} 
      />

      {/* Main Content Area */}
<div className={`flex-1 flex flex-col transition-all duration-300 overflow-hidden
  ${isCollapsed ? "ml-16" : "ml-64"} relative`}>

        {/* Subtle Background */}
<div className="absolute inset-0 z-0">
  <SubtleBackground red={red} />
</div>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-auto relative z-10 p-6 scrollbar-hidden">
          <Outlet />
        </div>

        {/* Footer - Fixed at bottom */}
<footer className="relative z-20 shrink-0">
  <Footer />
</footer>

      </div>
    </div>
  );
}