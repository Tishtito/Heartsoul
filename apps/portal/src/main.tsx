import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { AuthProvider, InstallPrompt, ThemeProvider } from "@heartsoul/shared";
import { api } from "./api";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider api={api} app="portal">
          <App />
        </AuthProvider>
      </BrowserRouter>
      <InstallPrompt appName="Teacher portal" />
    </ThemeProvider>
  </StrictMode>,
);
