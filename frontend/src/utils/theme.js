// Super Admin and customer pages use the red and white look (theme-red.css);
// Tionix members and engineers keep the blue look.
export const RED_THEME_ROLES = ["superadmin", "client"];

export function isRedTheme(role = localStorage.getItem("role")) {
  return RED_THEME_ROLES.includes((role || "").toLowerCase());
}
