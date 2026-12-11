// Local development only (npm start).
// Sends /api and /Documents requests from http://localhost:3000
// to the Python backend running on http://127.0.0.1:8000
const { createProxyMiddleware } = require("http-proxy-middleware");

const BACKEND = process.env.REACT_APP_BACKEND_URL || "http://127.0.0.1:8000";

module.exports = function (app) {
  app.use(
    ["/api", "/Documents"],
    createProxyMiddleware({ target: BACKEND, changeOrigin: true })
  );
};
