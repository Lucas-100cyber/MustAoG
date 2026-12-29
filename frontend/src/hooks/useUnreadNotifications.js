import { useCallback, useEffect, useMemo, useState } from "react";
import useAuth from "../context/useAuth.js";
import { getRecords } from "../lib/authApi.js";

export default function useUnreadNotifications() {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [readVersion, setReadVersion] = useState(0);

  const storageKey = useMemo(() => {
    const identity = user?.id || user?.email || "anonymous";
    return `maog.readNotifications.${identity}`;
  }, [user?.id, user?.email]);

  useEffect(() => {
    let active = true;
    getRecords("announcements")
      .then((records) => {
        if (active) setAnnouncements(Array.isArray(records) ? records : []);
      })
      .catch(() => {
        if (active) setAnnouncements([]);
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const readIds = useMemo(() => {
    void readVersion;
    try {
      return new Set(JSON.parse(localStorage.getItem(storageKey) || "[]"));
    } catch {
      return new Set();
    }
  }, [storageKey, readVersion]);

  const unreadCount = announcements.filter(
    (announcement) => !readIds.has(String(announcement.id)),
  ).length;

  const markRead = useCallback(() => {
    const ids = announcements.map((announcement) => String(announcement.id));
    localStorage.setItem(storageKey, JSON.stringify(ids));
    setReadVersion((current) => current + 1);
  }, [announcements, storageKey]);

  return { unreadCount, markRead };
}
