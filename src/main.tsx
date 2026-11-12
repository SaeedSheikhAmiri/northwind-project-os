import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import App from "./App";
import "./index.css";

const isFile = window.location.protocol === "file:";
const embedded = window.self !== window.top;
const Router = isFile || embedded ? HashRouter : BrowserRouter;
const base = import.meta.env.BASE_URL;
const basename = base.startsWith("/") && base !== "/" ? base.replace(/\/$/, "") : undefined;

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Router basename={basename}>
      <App />
    </Router>
  </React.StrictMode>
);
