import { Link, Outlet, Route, Routes } from "react-router";
import { BrandMark, ChangePasswordScreen, LoginScreen, RequireAuth, useAuth } from "@heartsoul/shared";
import HomePage from "./pages/HomePage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import ClassReportPage from "./pages/ClassReportPage.jsx";

function Shell() {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2">
            <BrandMark className="h-8 w-8" />
            <span className="font-display text-lg font-semibold">HeartSoul</span>
          </Link>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="hidden text-stone-600 sm:inline">{user.name}</span>
            <Link to="/change-password" className="text-stone-500 hover:text-stone-800">
              Password
            </Link>
            <button type="button" onClick={logout} className="font-medium text-brand-700">
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 pb-32 pt-5">
        <Outlet />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginScreen title="Teacher portal" subtitle="Take and sign your class register" />} />
      <Route path="/change-password" element={<ChangePasswordScreen />} />
      <Route
        element={
          <RequireAuth>
            <Shell />
          </RequireAuth>
        }
      >
        <Route index element={<HomePage />} />
        <Route path="classes/:classId/register" element={<RegisterPage />} />
        <Route path="classes/:classId/report" element={<ClassReportPage />} />
        <Route path="*" element={<p className="text-stone-500">Page not found.</p>} />
      </Route>
    </Routes>
  );
}
