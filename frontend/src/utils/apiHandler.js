// utils/apiHandler.js
export const handleApiError = (err) => {
  if (err.response) {
    const status = err.response.status;
    const data = err.response.data;

    if (status === 422 || status === 400) {
      // FastAPI style: { "detail": [ {type, loc, msg, input, ctx}, ... ] }
      if (data.detail && Array.isArray(data.detail)) {
        const messages = data.detail.map(item => item.msg || JSON.stringify(item)).join(" | ");
        return messages || "Validation error occurred.";
      }

      // Direct field errors like { "user_id": ["msg"], "email": ["msg"] }
      if (typeof data === "object" && !Array.isArray(data)) {
        const firstError = Object.values(data).flat()[0];
        return typeof firstError === "string" ? firstError : "Validation failed.";
      }

      return "Invalid data submitted.";
    }

    if (status === 401) return "Unauthorized – Please login again.";
    if (status === 403) return "You don't have permission.";

    return data?.detail || "Something went wrong. Try again.";
  }

  if (err.request) {
    return "Network error – cannot reach server. Please check your connection.";
  }

  return "An unexpected error occurred.";
};