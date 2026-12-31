import { Router } from "express";
import {
  exportActivityCsv,
  exportAttendanceCsv,
  exportContributionsCsv,
  exportLeadershipCsv,
  exportMembersCsv,
  exportMinutesCsv,
  exportMyData,
  exportRegistrationsCsv,
  exportServicesCsv,
} from "../controllers/exportController.js";
import { authenticate } from "../middleware/authenticate.js";

const exportRoutes = Router();

exportRoutes.use(authenticate);
exportRoutes.get("/members.csv", exportMembersCsv);
exportRoutes.get("/services.csv", exportServicesCsv);
exportRoutes.get("/attendance.csv", exportAttendanceCsv);
exportRoutes.get("/registrations.csv", exportRegistrationsCsv);
exportRoutes.get("/contributions.csv", exportContributionsCsv);
exportRoutes.get("/minutes.csv", exportMinutesCsv);
exportRoutes.get("/activity.csv", exportActivityCsv);
exportRoutes.get("/leadership.csv", exportLeadershipCsv);
exportRoutes.get("/me.json", exportMyData);

export default exportRoutes;
