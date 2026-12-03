// // PopupContext.jsx
// import { createContext, useContext, useState, useEffect } from "react";
// import { X, CheckCircle2, AlertCircle, Info } from "lucide-react";

// const PopupContext = createContext();

// export const PopupProvider = ({ children }) => {
//   const [popup, setPopup] = useState(null);           // For modal popups (success, warning, etc.)
//   const [formError, setFormError] = useState("");     // NEW: For form validation errors with auto-scroll

//   const [isVisible, setIsVisible] = useState(false);

//   // Auto-scroll when formError changes (Universal for all forms)
//   useEffect(() => {
//     if (formError) {
//       const timer = setTimeout(() => {
//         const errorElement = document.getElementById("form-error") ||
//                             document.querySelector(".error-container");
        
//         if (errorElement) {
//           errorElement.scrollIntoView({
//             behavior: "smooth",
//             block: "start"
//           });
//         } else {
//           window.scrollTo({ top: 0, behavior: "smooth" });
//         }
//       }, 80); // Small delay so DOM updates first

//       return () => clearTimeout(timer);
//     }
//   }, [formError]);

//   // Existing popup logic
//   useEffect(() => {
//     if (popup) {
//       setIsVisible(true);
//     } else {
//       setIsVisible(false);
//     }
//   }, [popup]);

//   const showPopup = (message, options = {}) => {
//     const { type = "success", duration = 4000 } = options;
//     setPopup({ message, type, duration });
//   };

//   const closePopup = () => {
//     setIsVisible(false);
//     setTimeout(() => setPopup(null), 300);
//   };

//   useEffect(() => {
//     if (popup?.duration && popup.duration > 0) {
//       const timer = setTimeout(closePopup, popup.duration);
//       return () => clearTimeout(timer);
//     }
//   }, [popup]);

//   // NEW: Function to show form error with auto scroll
//   const showFormError = (message) => {
//     setFormError(message || "An error occurred");
//     // Auto clear after 8 seconds (optional)
//     setTimeout(() => setFormError(""), 8000);
//   };

//   const clearFormError = () => setFormError("");

//   const config = {
//   success: {
//     title: "Success",
//     icon: (
//       <div className="bg-green-100 text-green-600 p-3 rounded-full">
//         <CheckCircle2 className="w-7 h-7" />
//       </div>
//     ),
//     titleClass: "text-green-600",
//     buttonClass: "bg-green-600 hover:bg-green-700",
//     progress: "bg-green-500"
//   },
//   error: {
//     title: "Error",
//     icon: (
//       <div className="bg-red-100 text-red-600 p-3 rounded-full">
//         <AlertCircle className="w-7 h-7" />
//       </div>
//     ),
//     titleClass: "text-red-600",
//     buttonClass: "bg-red-600 hover:bg-red-700",
//     progress: "bg-red-500"
//   },
//   warning: {
//     title: "Warning",
//     icon: (
//       <div className="bg-yellow-100 text-yellow-600 p-3 rounded-full">
//         <AlertCircle className="w-7 h-7" />
//       </div>
//     ),
//     titleClass: "text-yellow-600",
//     buttonClass: "bg-yellow-500 hover:bg-yellow-600",
//     progress: "bg-yellow-400"
//   },
//   info: {
//     title: "Info",
//     icon: (
//       <div className="bg-blue-100 text-blue-600 p-3 rounded-full">
//         <Info className="w-7 h-7" />
//       </div>
//     ),
//     titleClass: "text-blue-600",
//     buttonClass: "bg-blue-600 hover:bg-blue-700",
//     progress: "bg-blue-500"
//   }
// };

//   const current = config[popup?.type] || config.info;

//   return (
//     <PopupContext.Provider value={{
//       showPopup,
//       closePopup,
//       showFormError,     // ← New
//       clearFormError,    // ← New
//       formError          // ← Expose if needed
//     }}>
//       {children}

//       {/* Your existing beautiful modal popup */}
//       {popup && (
//         <div
//           className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-opacity duration-300 ease-in-out ${isVisible ? "opacity-100" : "opacity-0 pointer-events-none"}`}
//           onClick={closePopup}
//         >
//           <div className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm" onClick={(e) => e.stopPropagation()} />

//           <div onClick={(e) => e.stopPropagation()} className={`relative bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden transform transition-all duration-300 ${isVisible ? "scale-100 opacity-100" : "scale-95 opacity-0"}`}>
//             {/* Your existing modal content remains 100% unchanged */}
//             <div className="pt-8 pb-5 px-8 flex flex-col items-center border-b border-gray-100">
//               {current.icon}
//               <h3 className={`mt-4 text-xl font-semibold ${current.titleClass}`}>
//                 {current.title}
//               </h3>
//             </div>

//             <div className="px-8 py-6 text-center">
//               <p className="text-gray-600 leading-relaxed whitespace-pre-line">
//                 {popup.message}
//               </p>
//             </div>

//             <div className="px-8 pb-8 flex justify-center">
//               <button onClick={closePopup} className={`min-w-[140px] py-2.5 px-6 text-white font-medium rounded-lg shadow transition-all hover:shadow-md ${current.buttonClass}`}>
//                 {popup.type === "success" ? "Done" : "OK"}
//               </button>
//             </div>

//             <button onClick={closePopup} className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors">
//               <X className="w-5 h-5" />
//             </button>
//           </div>
//         </div>
//       )}
//     </PopupContext.Provider>
//   );
// };

// export const usePopup = () => {
//   const context = useContext(PopupContext);
//   if (!context) {
//     throw new Error("usePopup must be used within a PopupProvider");
//   }
//   return context;
// };
import { createContext, useContext, useState, useEffect } from "react";
import { X, CheckCircle2, AlertCircle, Info } from "lucide-react";

const PopupContext = createContext();

export const PopupProvider = ({ children }) => {
  const [popup, setPopup] = useState(null);
  const [formError, setFormError] = useState("");
  const [isVisible, setIsVisible] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);

  useEffect(() => {
    if (formError) {
      const timer = setTimeout(() => {
        const errorElement =
          document.getElementById("form-error") ||
          document.querySelector(".error-container");

        if (errorElement) {
          errorElement.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }, 80);

      return () => clearTimeout(timer);
    }
  }, [formError]);

  useEffect(() => {
    if (popup) {
      setIsVisible(true);
    } else {
      setIsVisible(false);
    }
  }, [popup]);

  const showPopup = (message, options = {}) => {
    const { type = "success", duration = 4000 } = options;
    setConfirmAction(null);
    setPopup({ message, type, duration });
  };

  const showConfirm = (message, onConfirm) => {
    setConfirmAction(() => onConfirm);
    setPopup({ message, type: "warning", duration: 0 });
  };

  const closePopup = () => {
    setIsVisible(false);
    setConfirmAction(null);
    setTimeout(() => setPopup(null), 300);
  };

  useEffect(() => {
    if (popup?.duration && popup.duration > 0) {
      const timer = setTimeout(closePopup, popup.duration);
      return () => clearTimeout(timer);
    }
  }, [popup]);

  const showFormError = (message) => {
    setFormError(message || "An error occurred");
    setTimeout(() => setFormError(""), 8000);
  };

  const clearFormError = () => setFormError("");

  const config = {
    success: {
      title: "Success",
      icon: (
        <div className="bg-green-100 text-green-600 p-3 rounded-full">
          <CheckCircle2 className="w-7 h-7" />
        </div>
      ),
      titleClass: "text-green-600",
      buttonClass: "bg-green-600 hover:bg-green-700",
      progress: "bg-green-500",
    },
    error: {
      title: "Error",
      icon: (
        <div className="bg-red-100 text-red-600 p-3 rounded-full">
          <AlertCircle className="w-7 h-7" />
        </div>
      ),
      titleClass: "text-red-600",
      buttonClass: "bg-red-600 hover:bg-red-700",
      progress: "bg-red-500",
    },
    warning: {
      title: "Warning",
      icon: (
        <div className="bg-yellow-100 text-yellow-600 p-3 rounded-full">
          <AlertCircle className="w-7 h-7" />
        </div>
      ),
      titleClass: "text-yellow-600",
      buttonClass: "bg-yellow-500 hover:bg-yellow-600",
      progress: "bg-yellow-400",
    },
    info: {
      title: "Info",
      icon: (
        <div className="bg-blue-100 text-blue-600 p-3 rounded-full">
          <Info className="w-7 h-7" />
        </div>
      ),
      titleClass: "text-blue-600",
      buttonClass: "bg-blue-600 hover:bg-blue-700",
      progress: "bg-blue-500",
    },
  };

  const current = config[popup?.type] || config.info;

  return (
    <PopupContext.Provider
      value={{
        showPopup,
        showConfirm,
        closePopup,
        showFormError,
        clearFormError,
        formError,
      }}
    >
      {children}

      {popup && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-opacity duration-300 ease-in-out ${
            isVisible ? "opacity-100" : "opacity-0 pointer-events-none"
          }`}
          onClick={closePopup}
        >
          <div
            className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm"
            onClick={(e) => e.stopPropagation()}
          />

          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden transform transition-all duration-300 ${
              isVisible ? "scale-100 opacity-100" : "scale-95 opacity-0"
            }`}
          >
            <div className="pt-8 pb-5 px-8 flex flex-col items-center border-b border-gray-100">
              {current.icon}
              <h3 className={`mt-4 text-xl font-semibold ${current.titleClass}`}>
                {current.title}
              </h3>
            </div>

            <div className="px-8 py-6 text-center">
              <p className="text-gray-600 leading-relaxed whitespace-pre-line">
                {popup.message}
              </p>
            </div>

            <div className="px-8 pb-8 flex justify-center gap-3">
              {confirmAction ? (
                <>
                  <button
                    onClick={closePopup}
                    className="min-w-[120px] py-2.5 px-4 bg-gray-300 hover:bg-gray-400 text-gray-800 font-medium rounded-lg shadow transition-all"
                  >
                    Cancel
                  </button>

                  <button
                    onClick={async () => {
                      await confirmAction();
                      closePopup();
                    }}
                    className={`min-w-[120px] py-2.5 px-4 text-white font-medium rounded-lg shadow transition-all hover:shadow-md ${current.buttonClass}`}
                  >
                    Confirm
                  </button>
                </>
              ) : (
                <button
                  onClick={closePopup}
                  className={`min-w-[140px] py-2.5 px-6 text-white font-medium rounded-lg shadow transition-all hover:shadow-md ${current.buttonClass}`}
                >
                  {popup.type === "success" ? "Done" : "OK"}
                </button>
              )}
            </div>

            <button
              onClick={closePopup}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </PopupContext.Provider>
  );
};

export const usePopup = () => {
  const context = useContext(PopupContext);
  if (!context) {
    throw new Error("usePopup must be used within a PopupProvider");
  }
  return context;
};