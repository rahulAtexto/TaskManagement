// import React, { useState } from "react";
// import axios from "axios";

// const Login = ({ setAuth, setRole }) => {
//   const [fields, setFields] = useState({
//     user_id: "",
//     password: "",
//   });

//   const [error, setError] = useState("");
//   const [loading, setLoading] = useState(false);
//   const [showPassword, setShowPassword] = useState(false);

//   const handleChange = (e) => {
//     const { name, value } = e.target;
//     setFields((prev) => ({ ...prev, [name]: value.trim() }));
//   };

//   const handleLogin = async (e) => {
//     e.preventDefault();
//     if (!fields.user_id.trim() || !fields.password) {
//       setError("Please enter User ID and password");
//       return;
//     }

//     setError("");
//     setLoading(true);

//     try {
//       const res = await axios.post("/api/login", {
//         user_id: fields.user_id.trim(),
//         password: fields.password,
//       });

//       const { access_token, role: receivedRole } = res.data;

//       localStorage.setItem("token", access_token);
//       localStorage.setItem("role", receivedRole.toLowerCase());

//       setRole(receivedRole.toLowerCase());
//       setAuth(true);
//     } catch (err) {
//       const msg =
//         err.response?.data?.detail || "Invalid credentials or server error";
//       setError(msg);
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="min-h-screen flex items-center justify-center relative overflow-hidden">

//       {/* 🔥 FAST MOVING GRADIENT (VISIBLE) */}
//       <div className="absolute inset-0 animate-gradient bg-[linear-gradient(120deg,#dbeafe,#bfdbfe,#c7d2fe,#e0f2fe,#dbeafe)] bg-[length:500%_500%]" />

//       {/* 🌊 MOVING AURORA */}
//       <div className="absolute inset-0 opacity-50 bg-[radial-gradient(circle_at_20%_30%,#93c5fd,transparent_40%),radial-gradient(circle_at_80%_70%,#c4b5fd,transparent_40%)] animate-aurora" />

//       {/* 🔵 BIG MOVING BLOBS (CLEAR MOTION) */}
//       <div className="absolute w-[500px] h-[500px] bg-blue-400/40 rounded-full blur-[120px] top-[-100px] left-[5%] animate-blob" />
//       <div className="absolute w-[450px] h-[450px] bg-indigo-400/40 rounded-full blur-[120px] bottom-[-120px] right-[5%] animate-blob animation-delay-2000" />
//       <div className="absolute w-[300px] h-[300px] bg-cyan-300/40 rounded-full blur-[100px] top-[40%] left-[40%] animate-blob animation-delay-4000" />

//       {/* ✨ GRID */}
//       <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle,#3b82f6_1px,transparent_1px)] [background-size:60px_60px]" />

//       {/* 🎞️ ANIMATIONS */}
//       <style>
// {`
//   /* Smooth gradient movement (NO page shift) */
//   @keyframes gradientMove {
//     0% { background-position: 0% 50%; }
//     50% { background-position: 100% 50%; }
//     100% { background-position: 0% 50%; }
//   }

//   .animate-gradient {
//     animation: gradientMove 8s ease infinite;
//   }

//   /* Blob movement (localized only, no global shift) */
//   @keyframes blob {
//     0% { transform: translate(0px, 0px); }
//     50% { transform: translate(40px, -30px); }
//     100% { transform: translate(0px, 0px); }
//   }

//   .animate-blob {
//     animation: blob 10s ease-in-out infinite;
//   }

//   .animation-delay-2000 {
//     animation-delay: 2s;
//   }

//   .animation-delay-4000 {
//     animation-delay: 4s;
//   }

//   /* Aurora WITHOUT shifting whole screen */
//   @keyframes auroraFade {
//     0%,100% { opacity: 0.4; }
//     50% { opacity: 0.7; }
//   }

//   .animate-aurora {
//     animation: auroraFade 6s ease-in-out infinite;
//   }
// `}
// </style>

//       {/* 💳 CARD */}
//       <div className="relative z-10 w-full max-w-[320px] bg-white/85 backdrop-blur-xl border border-gray-200 rounded-xl shadow-xl px-6 py-6">

//         <div className="flex flex-col items-center mb-5">
//           <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center shadow-md">
//             <span className="text-white text-lg font-bold">T</span>
//           </div>

//           <h2 className="text-gray-800 text-lg font-semibold mt-3">
//             Welcome Back
//           </h2>
//           <p className="text-gray-500 text-xs mt-1">Sign in to continue</p>
//         </div>

//         {error && (
//           <div className="mb-3 text-center text-xs text-red-600 bg-red-100 border border-red-200 rounded-md py-2">
//             {error}
//           </div>
//         )}

//         <form onSubmit={handleLogin} className="space-y-3">

//           <input
//             type="text"
//             name="user_id"
//             value={fields.user_id}
//             onChange={handleChange}
//             disabled={loading}
//             placeholder="User ID"
//             className="w-full px-3 py-2.5 rounded-md bg-gray-50 border border-gray-300 text-gray-800 placeholder-gray-400 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none transition"
//           />

//           <div className="relative">
//             <input
//               type={showPassword ? "text" : "password"}
//               name="password"
//               value={fields.password}
//               onChange={handleChange}
//               disabled={loading}
//               placeholder="Password"
//               className="w-full px-3 py-2.5 rounded-md bg-gray-50 border border-gray-300 text-gray-800 placeholder-gray-400 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none pr-12"
//             />

//             <button
//               type="button"
//               onClick={() => setShowPassword(!showPassword)}
//               className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-blue-600 hover:text-blue-500"
//             >
//               {showPassword ? "Hide" : "Show"}
//             </button>
//           </div>

//           <button
//             type="submit"
//             disabled={loading}
//             className={`w-full py-2.5 rounded-md text-sm font-semibold transition-all ${
//               loading
//                 ? "bg-blue-400 cursor-not-allowed"
//                 : "bg-blue-600 hover:bg-blue-500 active:scale-[0.98]"
//             } text-white`}
//           >
//             {loading ? "Signing..." : "Login"}
//           </button>
//         </form>
//       </div>
//     </div>
//   );
// };

// export default Login;




import React, { useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { useT, useI18n, LanguageSwitcher } from "../i18n";
import { takeExpiredFlag } from "../utils/session";
import { Eye, EyeOff } from "lucide-react";

const Login = ({ setAuth, setRole }) => {
  const t = useT();
  const { setLang } = useI18n();
  const [fields, setFields] = useState({
    user_id: "",
    password: "",
  });

  // Shown when the user was logged out because the 15-minute session ended
  const [error, setError] = useState(() =>
    takeExpiredFlag() ? t("Your session has expired. Please log in again.") : ""
  );
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFields((prev) => ({ ...prev, [name]: value.trim() }));
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!fields.user_id.trim() || !fields.password) {
      setError(t("Please enter User ID and password"));
      return;
    }

    setError("");
    setLoading(true);

    try {
      const res = await axios.post("/api/login", {
        user_id: fields.user_id.trim(),
        password: fields.password,
      });

      const { access_token, role: receivedRole, name, language } = res.data;

      localStorage.setItem("token", access_token);
      localStorage.setItem("role", receivedRole.toLowerCase());
      if (name) localStorage.setItem("name", name);
      // the account remembers its language
      if (language) setLang(language, { saveToAccount: false });

      setRole(receivedRole.toLowerCase());
      setAuth(true);
    } catch (err) {
      const msg =
        err.response?.data?.detail || "Invalid credentials or server error";
      setError(t(msg));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-min-height flex items-center justify-center relative overflow-hidden px-4 py-16">

      {/* 🔥 FAST MOVING GRADIENT (VISIBLE) */}
      <div className="absolute inset-0 animate-gradient bg-[linear-gradient(120deg,#dbeafe,#bfdbfe,#c7d2fe,#e0f2fe,#dbeafe)] bg-[length:500%_500%]" />

      {/* 🌊 MOVING AURORA */}
      <div className="absolute inset-0 opacity-50 bg-[radial-gradient(circle_at_20%_30%,#93c5fd,transparent_40%),radial-gradient(circle_at_80%_70%,#c4b5fd,transparent_40%)] animate-aurora" />

      {/* 🔵 BIG MOVING BLOBS (CLEAR MOTION) */}
      <div className="absolute w-[500px] h-[500px] bg-blue-400/40 rounded-full blur-[120px] top-[-100px] left-[5%] animate-blob" />
      <div className="absolute w-[450px] h-[450px] bg-indigo-400/40 rounded-full blur-[120px] bottom-[-120px] right-[5%] animate-blob animation-delay-2000" />
      <div className="absolute w-[300px] h-[300px] bg-cyan-300/40 rounded-full blur-[100px] top-[40%] left-[40%] animate-blob animation-delay-4000" />

      {/* ✨ GRID */}
      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle,#3b82f6_1px,transparent_1px)] [background-size:60px_60px]" />

      {/* 🎞️ ANIMATIONS */}
      <style>
{`
  /* Smooth gradient movement (NO page shift) */
  @keyframes gradientMove {
    0% { background-position: 0% 50%; }
    50% { background-position: 100% 50%; }
    100% { background-position: 0% 50%; }
  }

  .animate-gradient {
    animation: gradientMove 8s ease infinite;
  }

  /* Blob movement (localized only, no global shift) */
  @keyframes blob {
    0% { transform: translate(0px, 0px); }
    50% { transform: translate(40px, -30px); }
    100% { transform: translate(0px, 0px); }
  }

  .animate-blob {
    animation: blob 10s ease-in-out infinite;
  }

  .animation-delay-2000 {
    animation-delay: 2s;
  }

  .animation-delay-4000 {
    animation-delay: 4s;
  }

  /* Aurora WITHOUT shifting whole screen */
  @keyframes auroraFade {
    0%,100% { opacity: 0.4; }
    50% { opacity: 0.7; }
  }

  .animate-aurora {
    animation: auroraFade 6s ease-in-out infinite;
  }
`}
</style>

      {/* 💳 CARD */}
   <div className="absolute top-4 right-4 z-20"><LanguageSwitcher /></div>
   <div className="relative z-10 w-full max-w-[20rem] bg-white/85 backdrop-blur-xl border border-gray-200 rounded-xl shadow-xl px-6 py-6 pt-20">
      <div className="flex flex-col items-center mb-5 pt-1">
         <img
  src="/logo.png"
  alt="Logo"
  className="absolute top-[2px] inset-x-0 mx-auto w-32 h-32 object-contain"
/>


          <h2 className="text-gray-800 text-lg font-semibold mt-3">
            {t("Welcome Back")}
          </h2>
          <p className="text-gray-500 text-xs mt-1">{t("Sign in to continue")}</p>
        </div>

        {error && (
          <div className="mb-3 text-center text-xs text-red-600 bg-red-100 border border-red-200 rounded-md py-2">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-3">

          <input
            type="text"
            name="user_id"
            value={fields.user_id}
            onChange={handleChange}
            disabled={loading}
            placeholder={t("User ID")}
            className="w-full px-3 py-2.5 rounded-md bg-gray-50 border border-gray-300 text-gray-800 placeholder-gray-400 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none transition"
          />

          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              value={fields.password}
              onChange={handleChange}
              disabled={loading}
              placeholder={t("Password")}
              className="w-full px-3 py-2.5 rounded-md bg-gray-50 border border-gray-300 text-gray-800 placeholder-gray-400 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none pr-12"
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-500 hover:text-gray-800"
              aria-label={showPassword ? t("Hide password") : t("Show password")}
              title={showPassword ? t("Hide password") : t("Show password")}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-2.5 rounded-md text-sm font-semibold transition-all ${
              loading
                ? "bg-blue-400 cursor-not-allowed"
                : "bg-blue-600 hover:bg-blue-500 active:scale-[0.98]"
            } text-white`}
          >
            {loading ? t("Signing...") : t("Login")}
          </button>
          <div className="flex justify-between text-xs">
            <Link to="/forgot?for=username" className="py-1 text-blue-600 hover:underline">{t("Forgot username?")}</Link>
            <Link to="/forgot" className="py-1 text-blue-600 hover:underline">{t("Forgot password?")}</Link>
          </div>
        </form>

        <div className="mt-5 pt-4 border-t border-gray-200 text-center space-y-2">
          <p className="text-[11px] text-gray-500">{t("New here?")}</p>
          <div className="grid grid-cols-2 gap-2">
            <Link to="/signup/customer" className="py-2 rounded-md border border-blue-200 text-blue-700 text-xs font-medium hover:bg-blue-50">
              {t("Customer sign-up")}
            </Link>
            <Link to="/signup/engineer" className="py-2 rounded-md border border-blue-200 text-blue-700 text-xs font-medium hover:bg-blue-50">
              {t("Engineer sign-up")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;