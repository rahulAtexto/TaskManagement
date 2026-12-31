// import { useEffect, useState, useRef } from "react";
// import axios from "axios";
// import { Bell, Search } from "lucide-react";
// import { useNavigate } from "react-router-dom";

// function TopBar() {
//   const [user, setUser] = useState(null);
//   const [searchQuery, setSearchQuery] = useState("");
//   const [showDropdown, setShowDropdown] = useState(false);
//   const [filteredSuggestions, setFilteredSuggestions] = useState([]);
//   const searchRef = useRef(null);
//   const navigate = useNavigate();

//   const API = "http://127.0.0.1:8000/api";

//   // Comprehensive Searchable Pages
//   const pages = [
//     { label: "Add User", route: "/add-user" },
//     { label: "User List", route: "/user-list" },
//     { label: "Add Client", route: "/add-client" },
//     { label: "Client List", route: "/client-list" },
//     { label: "Assign Task", route: "/task-assign" },
//     { label: "Task Assign List", route: "/task-assign-list" },
//     { label: "Manage Task", route: "/manage-task" },
//     { label: "Manage Task List", route: "/manage-task-list" },
//     { label: "Add Subtask", route: "/add-subtask" },
//     { label: "Subtask List", route: "/subtask-list" },
//     { label: "Task Report", route: "/task-report" },
//   ];

//   useEffect(() => {
//     const token = localStorage.getItem("token");
//     if (!token) return;

//     axios
//       .get(`${API}/me`, { headers: { Authorization: `Bearer ${token}` } })
//       .then((res) => setUser(res.data))
//       .catch((err) => console.log(err));
//   }, []);

//   // Filter suggestions as user types
//   useEffect(() => {
//     if (searchQuery.trim() === "") {
//       setFilteredSuggestions([]);
//       setShowDropdown(false);
//       return;
//     }

//     const query = searchQuery.toLowerCase().trim();

//     const matches = pages.filter((page) =>
//       page.label.toLowerCase().includes(query)
//     );

//     setFilteredSuggestions(matches);
//     setShowDropdown(matches.length > 0);
//   }, [searchQuery]);

//   const handleSelect = (route) => {
//     navigate(route);
//     setSearchQuery("");
//     setShowDropdown(false);
//   };

//   const handleSearchSubmit = (e) => {
//     e.preventDefault();
//     if (filteredSuggestions.length > 0) {
//       navigate(filteredSuggestions[0].route); // Go to top match
//     }
//     setSearchQuery("");
//     setShowDropdown(false);
//   };

//   // Close dropdown when clicking outside
//   useEffect(() => {
//     const handleClickOutside = (e) => {
//       if (searchRef.current && !searchRef.current.contains(e.target)) {
//         setShowDropdown(false);
//       }
//     };
//     document.addEventListener("mousedown", handleClickOutside);
//     return () => document.removeEventListener("mousedown", handleClickOutside);
//   }, []);

//   const displayName = user?.client_name || user?.name || "User";
//   const displayRole = user?.client_id
//     ? "Client"
//     : user?.user_type === "engineer"
//     ? "Engineer"
//     : user?.user_type === "admin"
//     ? "Admin"
//     : "User";

//   return (
//     <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-6 shadow flex items-center justify-between relative z-10">
//       {/* LEFT SECTION */}
//       <div>
//         <h1 className="text-xl font-semibold">Dashboard</h1>
//         <p className="text-sm text-blue-100">Mobile Testing Management</p>
//       </div>

//       {/* RIGHT SECTION */}
//       <div className="flex items-center gap-4">
//         {/* SEARCH BAR WITH DROPDOWN */}
//         <div className="relative" ref={searchRef}>
//           <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center bg-white/10 backdrop-blur-md px-3 py-2 rounded-xl border border-white/10 w-80">
//             <Search size={16} className="text-blue-100" />
//             <input
//               type="text"
//               placeholder="Search pages... (try 'list' or 'add')"
//               value={searchQuery}
//               onChange={(e) => setSearchQuery(e.target.value)}
//               className="bg-transparent outline-none ml-2 text-sm text-white placeholder-blue-100 w-full"
//             />
//           </form>

//           {/* Dropdown Suggestions */}
//           {showDropdown && (
//             <div className="absolute mt-2 w-full bg-white rounded-xl shadow-xl py-2 z-50 max-h-80 overflow-auto">
//               {filteredSuggestions.map((item, index) => (
//                 <div
//                   key={index}
//                   onClick={() => handleSelect(item.route)}
//                   className="px-4 py-3 hover:bg-blue-50 cursor-pointer flex items-center gap-3 text-gray-700 hover:text-blue-600 transition"
//                 >
//                   <Search size={16} className="text-gray-400" />
//                   <span className="font-medium">{item.label}</span>
//                 </div>
//               ))}
//             </div>
//           )}
//         </div>

//         {/* NOTIFICATION */}
      

//         {/* USER CARD */}
//         <div className="flex items-center gap-3 bg-white/10 backdrop-blur-md px-3 py-2 rounded-xl border border-white/10">
//           <div className="w-9 h-9 rounded-full bg-white text-blue-600 flex items-center justify-center text-sm font-semibold shadow">
//             {displayName.charAt(0).toUpperCase()}
//           </div>
//           <div className="text-sm leading-tight">
//             <p className="font-medium text-white">{displayName}</p>
//             <p className="text-blue-100 text-xs">{displayRole}</p>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

// export default TopBar;




import { useEffect, useState, useRef } from "react";
import axios from "axios";
import { Bell, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useT, LanguageSwitcher, ROLE_LABELS } from "../i18n";

function TopBar() {
  const t = useT();
  const [user, setUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [filteredSuggestions, setFilteredSuggestions] = useState([]);
  const searchRef = useRef(null);
  const navigate = useNavigate();

  const API = "/api";

  // Comprehensive Searchable Pages
  const role = localStorage.getItem("role");

const adminPages = [
  { label: "Add User", route: "/add-user" },
  { label: "User List", route: "/user-list" },
  { label: "Add Client", route: "/add-client" },
  { label: "Client List", route: "/client-list" },
  { label: "Assign Task", route: "/task-assign" },
  { label: "Task Assign List", route: "/task-assign-list" },
  { label: "Manage Task", route: "/manage-task" },
  { label: "Manage Task List", route: "/manage-task-list" },
  { label: "Add Subtask", route: "/add-subtask" },
  { label: "Subtask List", route: "/subtask-list" },
  { label: "Task Report", route: "/task-report" },
];

const clientPages = [
  { label: "Add Project", route: "/add-project" },
  { label: "Project List", route: "/project-list" },
];

const superOnly = ["/add-user", "/add-client", "/client-list"];
const staffPages = [
  ...adminPages,
  { label: "Device proof check", route: "/proof-review" },
];
const pages =
  role === "client"
    ? clientPages
    : role === "superadmin"
    ? [...staffPages, { label: "Sign-up approvals", route: "/signups" }, { label: "Project inbox", route: "/project-inbox" }]
    : role === "member"
    ? staffPages.filter((p) => !superOnly.includes(p.route))
    : [];

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    axios
      .get(`${API}/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setUser(res.data))
      .catch((err) => console.log(err));
  }, []);

  // Filter suggestions as user types
  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredSuggestions([]);
      setShowDropdown(false);
      return;
    }

    const query = searchQuery.toLowerCase().trim();

    const matches = pages.filter((page) =>
      page.label.toLowerCase().includes(query) || t(page.label).toLowerCase().includes(query)
    );

    setFilteredSuggestions(matches);
    setShowDropdown(matches.length > 0);
  }, [searchQuery]);

  const handleSelect = (route) => {
    navigate(route);
    setSearchQuery("");
    setShowDropdown(false);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (filteredSuggestions.length > 0) {
      navigate(filteredSuggestions[0].route); // Go to top match
    }
    setSearchQuery("");
    setShowDropdown(false);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const displayName = user?.client_name || user?.name || "User";
  const displayRole = t(ROLE_LABELS[role] || "User");

  return (
    <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-4 sm:p-6 shadow flex flex-wrap items-center justify-between gap-3 relative z-10">
      {/* LEFT SECTION */}
      <div>
        <h1 className="text-xl font-semibold">{t("Dashboard")}</h1>
        <p className="text-sm text-blue-100">{t("Mobile Testing Management")}</p>
      </div>

      {/* RIGHT SECTION */}
      <div className="flex flex-wrap items-center gap-3 lg:gap-4 min-w-0">
        {/* SEARCH BAR WITH DROPDOWN */}
        <div className="relative" ref={searchRef}>
          <form onSubmit={handleSearchSubmit} className="hidden lg:flex items-center bg-white/10 backdrop-blur-md px-3 py-2 rounded-xl border border-white/10 w-56 xl:w-80">
            <Search size={16} className="text-blue-100" />
            <input
              type="text"
              placeholder={t("Search pages... (try 'list' or 'add')")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent outline-none ml-2 text-sm text-white placeholder-blue-100 w-full"
            />
          </form>

          {/* Dropdown Suggestions */}
          {showDropdown && (
            <div className="absolute mt-2 w-full bg-white rounded-xl shadow-xl py-2 z-50 max-h-80 overflow-auto">
              {filteredSuggestions.map((item, index) => (
                <div
                  key={index}
                  onClick={() => handleSelect(item.route)}
                  className="px-4 py-3 hover:bg-blue-50 cursor-pointer flex items-center gap-3 text-gray-700 hover:text-blue-600 transition"
                >
                  <Search size={16} className="text-gray-400" />
                  <span className="font-medium">{t(item.label)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <LanguageSwitcher dark />
      

        {/* USER CARD */}
        <div className="flex items-center gap-3 bg-white/10 backdrop-blur-md px-3 py-2 rounded-xl border border-white/10">
          <div className="w-9 h-9 shrink-0 rounded-full bg-white text-blue-600 flex items-center justify-center text-sm font-semibold shadow">
            {displayName.charAt(0).toUpperCase()}
          </div>
          <div className="text-sm leading-tight min-w-0">
            <p className="font-medium text-white">{displayName}</p>
            <p className="text-blue-100 text-xs">{displayRole}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TopBar;