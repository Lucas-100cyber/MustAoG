
import { useEffect, useState } from "react";
import AuthContext from "./AuthContext.js";
import {
  getCurrentUser,
  getMyActivityStats,
  logoutAccount,
  recordMyAppActivity,
} from "../lib/authApi.js";

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activityStats, setActivityStats] = useState(null);
  const [activeSeconds, setActiveSeconds] = useState(0);
  const [activityError, setActivityError] = useState("");

  function setUser(nextUser) {
    setUserState(nextUser);
    if (nextUser === null) {
      setActivityStats(null);
      setActiveSeconds(0);
      setActivityError("");
    }
  }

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

  useEffect(() => {
    if (!user?.id) return undefined;

    let active = true;
    const isAppActive = () =>
      document.visibilityState === "visible" && document.hasFocus();

    const applyStats = (stats) => {
      if (!active) return;
      setActivityStats(stats);
      setActiveSeconds(Number(stats.totalActiveSeconds) || 0);
      setActivityError("");
    };

    getMyActivityStats()
      .then(applyStats)
      .catch((error) => {
        if (active) {
          setActivityError(error.message || "Could not load your activity summary.");
        }
      });

    const syncActivity = async (force = false) => {
      if (!force && !isAppActive()) return;
      try {
        applyStats(await recordMyAppActivity());
      } catch (error) {
        if (active) {
          setActivityError(error.message || "Could not save your app activity.");
        }
      }
    };

    syncActivity();
    const handleVisibilityChange = () => {
      syncActivity(document.visibilityState !== "visible");
    };
    const handleFocus = () => syncActivity();
    const handleBlur = () => syncActivity(true);
    const secondTimer = window.setInterval(() => {
      if (isAppActive()) {
        setActiveSeconds((seconds) => seconds + 1);
      }
    }, 1000);
    const heartbeatTimer = window.setInterval(syncActivity, 30_000);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("blur", handleBlur);

    return () => {
      active = false;
      window.clearInterval(secondTimer);
      window.clearInterval(heartbeatTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("blur", handleBlur);
    };
  }, [user?.id]);

  async function logout() {
    try {
      await logoutAccount();
    } finally {
      setUser(null);
    }
  }

  function applyActivityStats(stats) {
    setActivityStats(stats);
    setActiveSeconds(Number(stats.totalActiveSeconds) || 0);
    setActivityError("");
  }

  const value = {
    user,
    isLoading,
    setUser,
    activityStats,
    activeSeconds,
    activityError,
    applyActivityStats,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
