/*
  Login session: a login lasts 15 minutes (set on the server).
  When it runs out, the user is sent to the login page with a message,
  instead of pages quietly failing to load.
*/
import axios from "axios";

const FLAG = "sessionExpired";

function tokenExpiry(token) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload.exp ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

export function expireSession() {
  if (!localStorage.getItem("token")) return;
  localStorage.removeItem("token");
  localStorage.removeItem("role");
  localStorage.removeItem("name");
  sessionStorage.setItem(FLAG, "1");
  window.location.replace("/login");
}

/** Read (once) whether the user was just logged out because the session ended. */
export function takeExpiredFlag() {
  const was = sessionStorage.getItem(FLAG) === "1";
  sessionStorage.removeItem(FLAG);
  return was;
}

let installed = false;
export function installSessionGuard() {
  if (installed) return;
  installed = true;

  // 1. Any request rejected with 401 while logged in → session is over
  axios.interceptors.response.use(
    (res) => res,
    (err) => {
      const url = err?.config?.url || "";
      const sentToken = !!err?.config?.headers?.Authorization;
      if (err?.response?.status === 401 && sentToken && !/\/(login|signup)/.test(url)) {
        expireSession();
      }
      return Promise.reject(err);
    }
  );

  // 2. Also log out right when the 15 minutes are up, even if the page is just sitting open
  setInterval(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    const exp = tokenExpiry(token);
    if (exp && Date.now() >= exp) expireSession();
  }, 15000);
}
