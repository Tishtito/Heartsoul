import { Route, Routes } from "react-router";
import { ChangePasswordScreen, LoginScreen, RequireAuth } from "@heartsoul/shared";
import Layout from "./components/Layout.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import SchoolPage from "./pages/SchoolPage.jsx";
import ReportsPage from "./pages/ReportsPage.jsx";
import AdminsPage from "./pages/AdminsPage.jsx";
import SettingsPage from "./pages/SettingsPage.jsx";
import AuditLogPage from "./pages/AuditLogPage.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginScreen title="Admin sign in" subtitle="Manage schools, classes and attendance" />} />
      <Route path="/change-password" element={<ChangePasswordScreen />} />
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="schools/:schoolId" element={<SchoolPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route
          path="admins"
          element={
            <RequireAuth roles={["super_admin"]}>
              <AdminsPage />
            </RequireAuth>
          }
        />
        <Route
          path="audit-log"
          element={
            <RequireAuth roles={["super_admin"]}>
              <AuditLogPage />
            </RequireAuth>
          }
        />
        <Route path="*" element={<p className="text-stone-500">Page not found.</p>} />
      </Route>
    </Routes>
  );
}
