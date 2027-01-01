import { Router } from "express";
import {
  getDepartment,
  getDepartments,
  patchDepartment,
  postDepartment,
  postDepartmentAnnouncement,
  putDepartmentLeaders,
  putDepartmentOffice,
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
departmentRoutes.put("/:departmentId/offices/:position", putDepartmentOffice);
departmentRoutes.post("/:departmentId/announcements", postDepartmentAnnouncement);
departmentRoutes.delete(
  "/:departmentId/announcements/:announcementId",
  removeDepartmentAnnouncement,
);

export default departmentRoutes;
