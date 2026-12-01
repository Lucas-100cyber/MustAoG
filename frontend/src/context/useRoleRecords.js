import { useContext } from "react";
import RoleRecordsContext from "./RoleRecordsContext.js";

export default function useRoleRecords() {
  const context = useContext(RoleRecordsContext);

  if (!context) {
    throw new Error("useRoleRecords must be used within a RoleRecordsProvider.");
  }

  return context;
}
