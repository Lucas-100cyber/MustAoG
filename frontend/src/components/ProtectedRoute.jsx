import { Navigate, Outlet, useLocation } from "react-router-dom";
import useAuth from "../context/useAuth.js";
import { isPrimaryRoute } from "../lib/rolePaths.js";
import FeedbackQuickAction from "./FeedbackQuickAction.jsx";

export default function ProtectedRoute({ roles }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <main className="app-shell flex min-h-screen items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        Loading account...
      </main>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  const primary = isPrimaryRoute(location.pathname, user.role);
  return (
    <div className={`authenticated-shell min-h-screen ${primary ? "lg:pl-64" : ""}`}>
      <Outlet />
      <FeedbackQuickAction />
    </div>
  );
}
