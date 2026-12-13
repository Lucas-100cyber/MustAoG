import { useState } from "react";
import { LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";

import useAuth from "../context/useAuth.js";

export default function LogoutButton({ className = "", label = "Log out", ariaLabel = "Log out" }) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={isLoggingOut}
      className={className}
      aria-label={ariaLabel}
    >
      <LogOut size={19} />
      <span>{isLoggingOut ? "Logging out..." : label}</span>
    </button>
  );
}
