import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import {
  endLiveServiceRoom,
  getLiveServiceAccess,
  getLiveServiceInteraction,
  getLiveServices,
  openLiveServiceRoom,
  patchLiveServiceFacilitator,
  postLiveService,
  postLiveServiceComment,
  putLiveServiceHand,
} from "../controllers/liveServiceController.js";

const liveServiceRoutes = Router();

liveServiceRoutes.use(authenticate);
liveServiceRoutes.get("/", getLiveServices);
liveServiceRoutes.post("/", postLiveService);
liveServiceRoutes.patch("/:liveServiceId/facilitator", patchLiveServiceFacilitator);
liveServiceRoutes.post("/:liveServiceId/open", openLiveServiceRoom);
liveServiceRoutes.post("/:liveServiceId/end", endLiveServiceRoom);
liveServiceRoutes.post("/:liveServiceId/token", getLiveServiceAccess);
liveServiceRoutes.get("/:liveServiceId/interactions", getLiveServiceInteraction);
liveServiceRoutes.post("/:liveServiceId/comments", postLiveServiceComment);
liveServiceRoutes.put("/:liveServiceId/hands", putLiveServiceHand);

export default liveServiceRoutes;
