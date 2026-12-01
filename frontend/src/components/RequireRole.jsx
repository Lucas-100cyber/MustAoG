import { Navigate } from "react-router-dom";
import { rolePaths } from "../data/roleDashboards.js";
import useAuth from "../context/useAuth.js";

export default function RequireRole({ role, children }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F2F2F2] text-sm text-gray-500">
        Loading your account...
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (role && user.role !== role) {
    return <Navigate to={rolePaths[user.role] || "/login"} replace />;
  }

  return children;
}
