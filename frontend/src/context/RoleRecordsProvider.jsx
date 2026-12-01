import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { getRecords, saveRecord } from "../lib/recordsApi.js";
import { rolePaths } from "../data/roleDashboards.js";
import RoleRecordsContext from "./RoleRecordsContext.js";
import useAuth from "./useAuth.js";

const recordSections = new Set([
  "announcements",
  "birthdays",
  "services",
  "cell",
  "profile",
]);

const emptyRecords = {
  announcements: [],
  birthdays: [],
  services: [],
  cell: [],
  profile: [],
};

export default function RoleRecordsProvider({ children }) {
  const { pathname } = useLocation();
  const { user, isLoading: isAuthLoading } = useAuth();
  const routeRole = pathname.split("/")[1];
  const role = Object.hasOwn(rolePaths, routeRole) ? routeRole : null;
  const [recordState, setRecordState] = useState({
    role,
    records: emptyRecords,
    isLoading: true,
    error: "",
  });

  useEffect(() => {
    let active = true;

    if (!role || isAuthLoading || user?.role !== role) {
      return undefined;
    }

    Promise.all(
      [...recordSections].map(async (section) => [
        section,
        await getRecords(section),
      ]),
    )
      .then((entries) => {
        if (active) {
          setRecordState({
            role,
            records: Object.fromEntries(entries),
            isLoading: false,
            error: "",
          });
        }
      })
      .catch((loadError) => {
        if (active) {
          setRecordState({
            role,
            records: emptyRecords,
            isLoading: false,
            error: loadError.message,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [isAuthLoading, role, user?.role]);

  const addRecord = useCallback(async (section, _submittedRole, record) => {
    if (!recordSections.has(section)) {
      throw new Error(`Unknown role record section: ${section}`);
    }

    try {
      const savedRecord = await saveRecord(section, record);
      setRecordState((current) => ({
        ...current,
        records:
          current.role === role
            ? {
                ...current.records,
                [section]: [savedRecord, ...current.records[section]],
              }
            : current.records,
        error: current.role === role ? "" : current.error,
      }));
      return savedRecord;
    } catch (saveError) {
      setRecordState((current) => ({
        ...current,
        error: current.role === role ? saveError.message : current.error,
      }));
      throw saveError;
    }
  }, [role]);

  const currentState = !role
    ? {
        role: null,
        records: emptyRecords,
        isLoading: false,
        error: "",
      }
    : recordState.role === role
      ? recordState
      : {
          role,
          records: emptyRecords,
          isLoading: true,
          error: "",
        };
  const { records, isLoading, error } = currentState;

  const value = useMemo(
    () => ({ records, addRecord, isLoading, error }),
    [records, addRecord, isLoading, error],
  );

  return (
    <RoleRecordsContext.Provider value={value}>
      {children}
    </RoleRecordsContext.Provider>
  );
}
