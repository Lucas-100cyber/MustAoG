
import { useEffect, useState } from "react";
import AuthContext from "./AuthContext.js";
import {
  getCurrentUser,
  logoutAccount,
} from "../lib/authApi.js";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const currentUser = await getCurrentUser();

        if (active) {
          setUser(currentUser);
        }
      } catch {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  async function logout() {
    try {
      await logoutAccount();
    } finally {
      setUser(null);
    }
  }

  const value = {
    user,
    isLoading,
    setUser,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
