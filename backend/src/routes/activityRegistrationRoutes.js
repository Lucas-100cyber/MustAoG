import { Router } from "express";
import {
  cancelActivityRegistration,
  getActivityRegistrations,
  getMyActivityRegistrations,
  registerForActivity,
} from "../controllers/activityRegistrationController.js";
import { authenticate } from "../middleware/authenticate.js";

const activityRegistrationRoutes = Router();
activityRegistrationRoutes.use(authenticate);
activityRegistrationRoutes.post("/", registerForActivity);
activityRegistrationRoutes.delete("/:serviceId", cancelActivityRegistration);
activityRegistrationRoutes.get("/convener", getActivityRegistrations);
activityRegistrationRoutes.get("/mine", getMyActivityRegistrations);

export default activityRegistrationRoutes;
