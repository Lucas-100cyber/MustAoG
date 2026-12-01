import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getCurrentUser,
  loginAccount,
  logoutAccount,
} from "../lib/authApi.js";
import AuthContext from "./AuthContext.js";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch((error) => {
        if (error.status !== 401) {
          console.error("Could not restore the signed-in user.", error);
        }
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (email, password) => {
    const authenticatedUser = await loginAccount(email, password);
    setUser(authenticatedUser);
    return authenticatedUser;
  }, []);

  const signOut = useCallback(async () => {
    await logoutAccount();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, isLoading, signIn, signOut }),
    [user, isLoading, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
