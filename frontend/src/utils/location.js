import { useEffect } from "react";
import axios from "axios";
import { authHeaders } from "./auth";

/** Ask the browser for the current position. Needs HTTPS (or localhost). */
export function getPosition({ timeout = 15000 } = {}) {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("This browser cannot share location"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy_m: pos.coords.accuracy,
        }),
      (err) =>
        reject(
          new Error(
            err.code === 1
              ? "Location permission was refused. Please allow location for this site."
              : "Could not get your location. Please try again."
          )
        ),
      { enableHighAccuracy: true, timeout, maximumAge: 30000 }
    );
  });
}

/** Send one location point for a task (fails quietly). */
export async function sendLocation(taskId, event = "ping") {
  try {
    const pos = await getPosition();
    await axios.post(`/api/tasks/${taskId}/location`, { ...pos, event }, authHeaders());
    return pos;
  } catch {
    return null;
  }
}

/** While a job page is open, send the engineer's location every 2 minutes. */
export function useLocationPings(taskId, enabled = true, everyMs = 120000) {
  useEffect(() => {
    if (!taskId || !enabled) return undefined;
    sendLocation(taskId, "ping");
    const id = setInterval(() => sendLocation(taskId, "ping"), everyMs);
    return () => clearInterval(id);
  }, [taskId, enabled, everyMs]);
}
