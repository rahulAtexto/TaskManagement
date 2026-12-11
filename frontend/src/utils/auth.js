// Small helpers shared by the new pages
export const authHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

export const errorText = (err, fallback = "Something went wrong. Try again.") => {
  const d = err?.response?.data?.detail;
  if (Array.isArray(d)) return d.map((x) => x.msg).join(" | ");
  return d || fallback;
};

// Roles: superadmin, member, engineer, client
export const isStaffRole = (role) => role === "superadmin" || role === "member";
