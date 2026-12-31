import { useEffect, useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  FolderPlus,
  Users,
  Database,
  LogOut,
  ListTodo,
  Inbox,
  UserCheck,
  ShieldCheck,
  Timer,
  Coins,
} from "lucide-react";
import { useT, useI18n, LanguageSwitcher } from "../i18n";

function Sidebar({ role, isCollapsed, setIsCollapsed, isDesktop }) {

  const [taskManagerOpen, setTaskManagerOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [masterOpen, setMasterOpen] = useState(false);

  const t = useT();
  const { lang, setLang } = useI18n();
  const isClient = role === "client";
  const isEngineer = role === "engineer";
  const isSuper = role === "superadmin";
  const isUser = isSuper || role === "member"; // Super Admin or Tionix member

  // what this person has been given (the Super Admin has everything)
  const [perms, setPerms] = useState([]);
  useEffect(() => {
    if (!isUser) return;
    axios
      .get("/api/me", { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } })
      .then((res) => setPerms(res.data.permissions || []))
      .catch(() => setPerms([]));
  }, [isUser]);
  const can = (code) => isSuper || perms.includes(code);

  const navigate = useNavigate();

  const toggleCollapse = () => {
    setIsCollapsed((prev) => !prev);
  };

  const handleIconClick = (e, action) => {
    if (isCollapsed) {
      e.preventDefault();
      setIsCollapsed(false);
    } else {
      action?.();
    }
  };

  // Phone and tablet: the open menu lies over the page, so close it after a choice.
  // (In the narrow icon menu a click only opens the menu, see handleIconClick.)
  const closeAfterLink = (e) => {
    if (!isDesktop && !isCollapsed && e.target.closest("a")) setIsCollapsed(true);
  };

  return (
    <div
      onClick={closeAfterLink}
      className={`fixed left-0 top-0 app-height z-50 transition-all duration-300 ${
        isCollapsed ? "w-16 max-md:invisible max-md:-translate-x-full" : "w-64 max-w-[85vw]"
      } text-sm`}
    >
      <div className="h-full bg-white border-r border-gray-200 shadow-sm flex flex-col overflow-y-auto scrollbar-hide">
        {/* HEADER */}
        <div className="flex items-center justify-between px-4 py-5 border-b border-gray-100 scrollbar-hide">
          <div className="flex items-center gap-2">
            {isCollapsed ? (
              <img src="/tionix-x.png" alt="Tionix One" className="w-8 h-8 object-contain" />
            ) : (
              <img src="/tionix-one-logo.png" alt="Tionix One" className="h-10 w-auto object-contain" />
            )}
          </div>

          <button
            onClick={toggleCollapse}
            aria-label={isCollapsed ? t("Open menu") : t("Close menu")}
            className="p-1.5 rounded-lg hover:bg-gray-100"
          >
            {isCollapsed ? "›" : "‹"}
          </button>
        </div>

        {/* MENU */}
        <div className="flex-1 overflow-y-auto py-4 px-2 space-y-1">

          {/* DASHBOARD */}
          <Link
            to={isClient ? "/client-dashboard" : isEngineer ? "/engineer-dashboard" : "/dashboard"}
            onClick={(e) => handleIconClick(e)}
            className={`flex items-center px-3 py-2 rounded-xl transition hover:bg-blue-50 ${
              isCollapsed ? "justify-center" : "gap-3"
            }`}
          >
            <LayoutDashboard size={20} className="text-blue-600" />
            {!isCollapsed && <span className="font-medium">{t("Dashboard")}</span>}
          </Link>

          {/* CLIENT ONLY */}
          {isClient && (
            <Link
              to="/project-list"
              onClick={(e) => handleIconClick(e)}
              className={`flex items-center px-3 py-2 rounded-xl transition hover:bg-blue-50 ${
                isCollapsed ? "justify-center" : "gap-3"
              }`}
            >
              <FolderPlus size={20} className="text-blue-500" />
              {!isCollapsed && <span>{t("Project Reports & Lists")}</span>}
            </Link>
          )}

          {/* USER - TASK MANAGER (Now matches Master Data style) */}
          {isSuper && (
            <>
              <Link to="/signups" onClick={(e) => handleIconClick(e)}
                className={`flex items-center px-3 py-2 rounded-xl transition hover:bg-blue-50 ${isCollapsed ? "justify-center" : "gap-3"}`}>
                <UserCheck size={20} className="text-blue-500" />
                {!isCollapsed && <span>{t("Sign-up approvals")}</span>}
              </Link>
              <Link to="/country-pricing" onClick={(e) => handleIconClick(e)}
                className={`flex items-center px-3 py-2 rounded-xl transition hover:bg-blue-50 ${isCollapsed ? "justify-center" : "gap-3"}`}>
                <Coins size={20} className="text-blue-500" />
                {!isCollapsed && <span>{t("Country pricing")}</span>}
              </Link>
              <Link to="/project-inbox" onClick={(e) => handleIconClick(e)}
                className={`flex items-center px-3 py-2 rounded-xl transition hover:bg-blue-50 ${isCollapsed ? "justify-center" : "gap-3"}`}>
                <Inbox size={20} className="text-blue-500" />
                {!isCollapsed && <span>{t("Project inbox")}</span>}
              </Link>
              <Link to="/create-project" onClick={(e) => handleIconClick(e)}
                className={`flex items-center px-3 py-2 rounded-xl transition hover:bg-blue-50 ${isCollapsed ? "justify-center" : "gap-3"}`}>
                <FolderPlus size={20} className="text-blue-500" />
                {!isCollapsed && <span>{t("Create project")}</span>}
              </Link>
            </>
          )}

          {isUser && (
            <Link to="/proof-review" onClick={(e) => handleIconClick(e)}
              className={`flex items-center px-3 py-2 rounded-xl transition hover:bg-blue-50 ${isCollapsed ? "justify-center" : "gap-3"}`}>
              <ShieldCheck size={20} className="text-blue-500" />
              {!isCollapsed && <span>{t("Device proof check")}</span>}
            </Link>
          )}

          {isUser && (
            <Link to="/task-board" onClick={(e) => handleIconClick(e)}
              className={`flex items-center px-3 py-2 rounded-xl transition hover:bg-blue-50 ${isCollapsed ? "justify-center" : "gap-3"}`}>
              <Timer size={20} className="text-blue-500" />
              {!isCollapsed && <span>{t("Deadlines & reviews")}</span>}
            </Link>
          )}

          {isUser && (
            <>
              {/* Task Manager Main */}
              <button
                onClick={(e) =>
                  handleIconClick(e, () => setTaskManagerOpen(!taskManagerOpen))
                }
                className={`w-full flex items-center px-3 py-2 rounded-xl transition hover:bg-blue-50 ${
                  isCollapsed ? "justify-center" : "justify-between"
                }`}
              >
                <div className="flex items-center gap-3">
                  <ListTodo size={20} className="text-blue-500" />
                  {!isCollapsed && <span>{t("Task Manager")}</span>}
                </div>
                {!isCollapsed && (
                  <span>{taskManagerOpen ? "−" : "+"}</span>
                )}
              </button>

              {/* Task Manager Submenu - Exact same style as Master Data */}
              {!isCollapsed && taskManagerOpen && (
                <div className="ml-8 space-y-3 mt-1 px-1">

                  {/* Task Assignment */}
                  <p className="text-xs uppercase text-gray-500 font-medium px-2">
                    {t("Task Assignment")}
                  </p>
                  <Link to="/task-assign" className="block text-sm px-4 py-1.5 rounded hover:bg-blue-50">
                    {t("Assign Task")}
                  </Link>
                  <Link to="/task-assign-list" className="block text-sm px-4 py-1.5 rounded hover:bg-blue-50">
                    {t("Task List")}
                  </Link>

                  {/* Task Management */}
                  <p className="text-xs uppercase text-gray-500 font-medium px-2">
                    {t("Task Management")}
                  </p>
                  <Link to="/manage-task" className="block text-sm px-4 py-1.5 rounded hover:bg-blue-50">
                    {t("Manage Task")}
                  </Link>
                  <Link to="/manage-task-list" className="block text-sm px-4 py-1.5 rounded hover:bg-blue-50">
                    {t("Task List")}
                  </Link>
                    <Link to="/task-report" className="block text-sm px-4 py-1.5 rounded hover:bg-blue-50">
                    {t("Report")}
                  </Link>
                </div>
              )}

              {/* Users */}
              <button
                onClick={(e) =>
                  handleIconClick(e, () => setUserOpen(!userOpen))
                }
                className={`w-full flex items-center px-3 py-2 rounded-xl transition hover:bg-blue-50 ${
                  isCollapsed ? "justify-center" : "justify-between"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Users size={20} className="text-blue-500" />
                  {!isCollapsed && <span>{t("Users")}</span>}
                </div>
                {!isCollapsed && <span>{userOpen ? "−" : "+"}</span>}
              </button>

              {!isCollapsed && userOpen && (
                <div className="ml-8 space-y-1 mt-1">
                  {can("user_add") && (
                    <Link to="/add-user" className="block text-sm px-3 py-1.5 rounded hover:bg-blue-50">
                      {t("Add User")}
                    </Link>
                  )}
                  <Link to="/user-list" className="block text-sm px-3 py-1.5 rounded hover:bg-blue-50">
                    {isSuper ? t("User List") : t("My engineers")}
                  </Link>
                </div>
              )}

              {/* Master Data - unchanged */}
              <button
                onClick={(e) =>
                  handleIconClick(e, () => setMasterOpen(!masterOpen))
                }
                className={`w-full flex items-center px-3 py-2 rounded-xl transition hover:bg-blue-50 ${
                  isCollapsed ? "justify-center" : "justify-between"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Database size={20} className="text-blue-500" />
                  {!isCollapsed && <span>{t("Master Data")}</span>}
                </div>
                {!isCollapsed && (
                  <span>{masterOpen ? "−" : "+"}</span>
                )}
              </button>

              {!isCollapsed && masterOpen && (
                <div className="ml-8 space-y-3 mt-2 px-1">
                  {[
                    { title: "Sub Task", add: "/add-subtask", list: "/subtask-list", addPerm: "subtask_add" },
                    { title: "Client", add: "/add-client", list: "/client-list", addPerm: "client_add" },
                    // { title: "City", add: "/add-city", list: "/city-list" },
                    // { title: "Department", add: "/add-department", list: "/department-list" },
                    // { title: "Location", add: "/add-location", list: "/location-list" },
                  ].map((item) => (
                    <div key={item.title} className="space-y-1">
                      <p className="text-xs uppercase text-gray-500 font-medium px-2">
                        {t(item.title)}
                      </p>
                      {can(item.addPerm) && (
                        <Link to={item.add} className="block text-sm px-4 py-1.5 rounded hover:bg-blue-50">
                          {t(`Add ${item.title}`)}
                        </Link>
                      )}
                      <Link to={item.list} className="block text-sm px-4 py-1.5 rounded hover:bg-blue-50">
                        {t(`${item.title} List`)}
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* LANGUAGE + LOGOUT */}
        <div className="p-3 border-t border-gray-100 space-y-2">
          {isCollapsed ? (
            <button
              onClick={() => setLang(lang === "zh" ? "en" : "zh")}
              title={lang === "zh" ? "English" : "中文"}
              className="w-full py-2 rounded-xl bg-gray-50 hover:bg-blue-50 text-xs font-semibold text-gray-700"
            >
              {lang === "zh" ? "EN" : "中"}
            </button>
          ) : (
            <div className="flex justify-center"><LanguageSwitcher /></div>
          )}
          <button
            onClick={() => navigate("/logout")}
            className={`w-full flex items-center justify-center py-2.5 rounded-xl bg-gray-50 hover:bg-red-50 hover:text-red-600 transition ${
              isCollapsed ? "p-2" : "gap-2.5"
            }`}
          >
            <LogOut size={18} className="text-gray-600" />
            {!isCollapsed && <span className="font-medium">{t("Logout")}</span>}
          </button>
        </div>
      </div>
    </div>
  );
}

export default Sidebar;