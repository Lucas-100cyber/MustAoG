import { Router } from "express";
import {
  assignChurchCellOffice,
  assignChurchLeadershipRole,
  getChurchLeadership,
  removeChurchLeader,
} from "../controllers/churchLeadershipController.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRole } from "../middleware/authorizeRole.js";
import { roles } from "../constants/roles.js";

const churchLeadershipRoutes = Router();

churchLeadershipRoutes.use(authenticate, authorizeRole(roles.CHURCH_ADMIN, roles.SUPERADMIN));
churchLeadershipRoutes.get("/", getChurchLeadership);
churchLeadershipRoutes.put("/cell-offices/:cellId/:position", assignChurchCellOffice);
churchLeadershipRoutes.put("/:userId", assignChurchLeadershipRole);
churchLeadershipRoutes.delete("/:userId", removeChurchLeader);

export default churchLeadershipRoutes;
