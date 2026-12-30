import { Navigate, Outlet } from "react-router-dom";
import useAuth from "../context/useAuth.js";

export default function ProtectedRoute({ roles }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <main className="app-shell flex min-h-screen items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        Loading account...
      </main>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return (
    <div className="authenticated-shell min-h-screen lg:pl-64">
      <Outlet />
    </div>
  );
}
