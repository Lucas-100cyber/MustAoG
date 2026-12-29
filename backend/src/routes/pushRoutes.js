import { Router } from "express";
import {
  deletePushSubscriptionController,
  getMyPushSubscriptions,
  getPushConfiguration,
  savePushSubscriptionController,
} from "../controllers/pushController.js";
import { authenticate } from "../middleware/authenticate.js";

const pushRoutes = Router();

pushRoutes.get("/config", getPushConfiguration);
pushRoutes.use(authenticate);
pushRoutes.get("/subscriptions/mine", getMyPushSubscriptions);
pushRoutes.post("/subscriptions", savePushSubscriptionController);
pushRoutes.delete("/subscriptions", deletePushSubscriptionController);

export default pushRoutes;
