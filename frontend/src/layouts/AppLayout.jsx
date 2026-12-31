import { useState, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Footer from "../components/Footer";
import SubtleBackground from "../components/SubtleBackground";
import { isRedTheme } from "../utils/theme";
import useMediaQuery from "../utils/useMediaQuery";
import { useT } from "../i18n";
import { Menu } from "lucide-react";

/**
 * Phone:            the menu is hidden and opens over the page from the button at the top.
 * Tablet:           a narrow icon menu; opened, it lies over the page.
 * Laptop, PC, TV:   the menu sits beside the page, wide on the dashboard and narrow elsewhere.
 */
export default function AppLayout({ role }) {
  const t = useT();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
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
    setIsCollapsed(!(isDashboardPage && isDesktop));
  }, [location.pathname, isDashboardPage, isDesktop]);

  const menuOver = !isDesktop && !isCollapsed;    // the open menu covers part of the page
  useEffect(() => {
    if (!menuOver) return undefined;
    const onKey = (e) => e.key === "Escape" && setIsCollapsed(true);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOver]);

  return (
    <div className="flex app-height bg-gray-100 overflow-hidden relative scrollbar-hidden">
      
      {/* Sidebar */}
      <Sidebar 
        isCollapsed={isCollapsed} 
        setIsCollapsed={setIsCollapsed} 
        role={safeRole} 
        isDesktop={isDesktop}
      />
      {menuOver && (
        <div className="fixed inset-0 z-40 bg-black/40" onClick={() => setIsCollapsed(true)} aria-hidden="true" />
      )}

      {/* Main Content Area */}
<div className={`flex-1 min-w-0 flex flex-col transition-all duration-300 overflow-hidden
  ml-0 md:ml-16 ${isCollapsed ? "" : "lg:ml-64"} relative`}>

        {/* Phone: top bar with the menu button. Lower than the page (z-10), so pop-ups cover it */}
        <header className="md:hidden relative z-[1] shrink-0 flex items-center gap-3 bg-white border-b border-gray-200 px-3 py-2">
          <button type="button" onClick={() => setIsCollapsed(false)} aria-label={t("Open menu")} aria-expanded={menuOver}
            className="p-2 rounded-lg text-gray-700 hover:bg-gray-100">
            <Menu size={24} />
          </button>
          <img src="/tionix-one-logo.png" alt="Tionix One" className="h-8 w-auto object-contain" />
        </header>

        {/* Subtle Background */}
<div className="absolute inset-0 z-0">
  <SubtleBackground red={red} />
</div>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-auto relative z-10 p-2 sm:p-4 lg:p-6 scrollbar-hidden">
          <Outlet />
        </div>

        {/* Footer - Fixed at bottom */}
<footer className="relative z-[1] shrink-0">
  <Footer />
</footer>

      </div>
    </div>
  );
}