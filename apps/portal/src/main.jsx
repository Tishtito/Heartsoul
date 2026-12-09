import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { AuthProvider } from "@heartsoul/shared";
import { api } from "./api.js";
import App from "./App.jsx";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider api={api} app="portal">
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
