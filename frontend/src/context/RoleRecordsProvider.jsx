import { useCallback, useMemo, useState } from "react";
import RoleRecordsContext from "./RoleRecordsContext.js";

const recordSections = new Set([
  "announcements",
  "birthdays",
  "services",
  "cell",
  "profile",
]);

export default function RoleRecordsProvider({ children }) {
  const [records, setRecords] = useState({
    announcements: [],
    birthdays: [],
    services: [],
    cell: [],
    profile: [],
  });

  const addRecord = useCallback((section, role, record) => {
    if (!recordSections.has(section)) {
      throw new Error(`Unknown role record section: ${section}`);
    }

    setRecords((current) => ({
      ...current,
      [section]: [
        {
          ...record,
          id: `${Date.now()}-${Math.random()}`,
          submittedBy: role,
        },
        ...current[section],
      ],
    }));
  }, []);

  const value = useMemo(() => ({ records, addRecord }), [records, addRecord]);

  return (
    <RoleRecordsContext.Provider value={value}>
      {children}
    </RoleRecordsContext.Provider>
  );
}
