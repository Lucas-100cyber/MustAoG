import { Navigate } from "react-router-dom";
import { rolePaths } from "../data/roleDashboards.js";
import useAuth from "../context/useAuth.js";

export default function SignedInRedirect({ page = "home" }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <main className="p-8 text-center text-sm text-gray-500">Checking your account...</main>;
  }
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={page === "home" ? rolePaths[user.role] : `/${user.role}/${page}`} replace />;
}
