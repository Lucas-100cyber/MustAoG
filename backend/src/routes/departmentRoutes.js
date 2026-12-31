import { Router } from "express";
import {
  getDepartment,
  getDepartments,
  patchDepartment,
  postDepartment,
  postDepartmentAnnouncement,
  putDepartmentLeaders,
  removeDepartment,
  removeDepartmentAnnouncement,
} from "../controllers/departmentController.js";
import { authenticate } from "../middleware/authenticate.js";

const departmentRoutes = Router();

departmentRoutes.use(authenticate);
departmentRoutes.get("/", getDepartments);
departmentRoutes.get("/:departmentId", getDepartment);
departmentRoutes.post("/", postDepartment);
departmentRoutes.patch("/:departmentId", patchDepartment);
departmentRoutes.delete("/:departmentId", removeDepartment);
departmentRoutes.put("/:departmentId/leaders", putDepartmentLeaders);
departmentRoutes.post("/:departmentId/announcements", postDepartmentAnnouncement);
departmentRoutes.delete(
  "/:departmentId/announcements/:announcementId",
  removeDepartmentAnnouncement,
);

export default departmentRoutes;
