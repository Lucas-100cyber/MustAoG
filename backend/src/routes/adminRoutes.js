import { Router } from "express";
import {
  deleteAdminUser,
  getAdminAuditLogs,
  getAdminUsers,
  patchAdminUserRole,
  patchAdminUserStatus,
  postAdminUserPasswordReset,
} from "../controllers/adminController.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRole } from "../middleware/authorizeRole.js";
import { roles } from "../constants/roles.js";

const adminRoutes = Router();

adminRoutes.use(authenticate, authorizeRole(roles.SUPERADMIN));
adminRoutes.get("/users", getAdminUsers);
adminRoutes.patch("/users/:userId/role", patchAdminUserRole);
adminRoutes.patch("/users/:userId/status", patchAdminUserStatus);
adminRoutes.post("/users/:userId/reset-password", postAdminUserPasswordReset);
adminRoutes.delete("/users/:userId", deleteAdminUser);
adminRoutes.get("/audit-logs", getAdminAuditLogs);

export default adminRoutes;
