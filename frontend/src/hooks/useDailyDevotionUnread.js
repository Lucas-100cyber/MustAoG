import { useCallback, useMemo, useState } from "react";
import useAuth from "../context/useAuth.js";

function getBlantyreDateKey() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Blantyre",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export default function useDailyDevotionUnread() {
  const { user } = useAuth();
  const todayKey = getBlantyreDateKey();
  const storageKey = useMemo(
    () =>
      `maog.devotionRead.${user?.id || user?.email || "anonymous"}`,
    [user?.id, user?.email],
  );
  const [readDay, setReadDay] = useState(() => {
    try {
      return localStorage.getItem(storageKey) || "";
    } catch {
      return "";
    }
  });
  const unreadCount = readDay === todayKey ? 0 : 1;

  const markRead = useCallback(() => {
    try {
      localStorage.setItem(storageKey, todayKey);
    } catch {
      // Ignore storage failures; the badge simply stays visible.
    }
    setReadDay(todayKey);
  }, [storageKey, todayKey]);

  return { unreadCount, markRead };
}
