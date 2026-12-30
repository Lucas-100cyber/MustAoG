import { Router } from "express";
import {
  awardLearningActivity,
  getLearningActivityStats,
  checkInToService,
  getMyActivityStats,
  getMyServiceAttendance,
  recordMyActivity,
} from "../controllers/memberActivityController.js";
import { authenticate } from "../middleware/authenticate.js";

const memberActivityRoutes = Router();

memberActivityRoutes.use(authenticate);
memberActivityRoutes.get("/stats", getMyActivityStats);
memberActivityRoutes.post("/heartbeat", recordMyActivity);
memberActivityRoutes.get("/learning", getLearningActivityStats);
memberActivityRoutes.post("/learning", awardLearningActivity);
memberActivityRoutes.get("/attendance", getMyServiceAttendance);
memberActivityRoutes.post("/attendance/:serviceId", checkInToService);

export default memberActivityRoutes;
