import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import { installSessionGuard } from "./utils/session";

installSessionGuard();

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);

