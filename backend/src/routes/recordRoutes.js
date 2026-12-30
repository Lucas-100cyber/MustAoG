import { Router } from "express";
import {
  deleteRecordController,
  getArchivedRecords,
  getRecords,
  getServiceSemesterLogs,
  patchRecord,
  postRecord,
} from "../controllers/recordController.js";
import { authenticate } from "../middleware/authenticate.js";

const recordRoutes = Router();

recordRoutes.get("/:section", (request, response, next) => {
  if (["announcements", "birthdays", "services"].includes(request.params.section)) {
    return getRecords(request, response);
  }
  return authenticate(request, response, next);
});

recordRoutes.use(authenticate);
recordRoutes.get("/:section/archive", getArchivedRecords);
recordRoutes.get("/:section/semester-logs", getServiceSemesterLogs);
recordRoutes.get("/:section", getRecords);
recordRoutes.post("/:section", postRecord);
recordRoutes.patch("/:section/:id", patchRecord);
recordRoutes.delete("/:section/:id", deleteRecordController);

export default recordRoutes;
