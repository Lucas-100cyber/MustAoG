import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import {
  endLiveServiceRoom,
  getLiveServiceAccess,
  getLiveServiceInteraction,
  getLiveServiceAudits,
  getLiveServices,
  openLiveServiceRoom,
  patchLiveServiceFacilitator,
  patchLiveServiceSchedule,
  postLiveService,
  postLiveServiceComment,
  postLiveServiceLeave,
  postLiveServiceScreenShare,
  postLiveServiceBreak,
  deleteLiveServiceRoom,
  disableLiveServiceRoom,
  enableLiveServiceRoom,
  putLiveServiceHand,
} from "../controllers/liveServiceController.js";

const liveServiceRoutes = Router();

liveServiceRoutes.use(authenticate);
liveServiceRoutes.get("/", getLiveServices);
liveServiceRoutes.get("/audit", getLiveServiceAudits);
liveServiceRoutes.post("/", postLiveService);
liveServiceRoutes.patch("/:liveServiceId/facilitator", patchLiveServiceFacilitator);
liveServiceRoutes.patch("/:liveServiceId/schedule", patchLiveServiceSchedule);
liveServiceRoutes.post("/:liveServiceId/open", openLiveServiceRoom);
liveServiceRoutes.post("/:liveServiceId/end", endLiveServiceRoom);
liveServiceRoutes.post("/:liveServiceId/token", getLiveServiceAccess);
liveServiceRoutes.get("/:liveServiceId/interactions", getLiveServiceInteraction);
liveServiceRoutes.post("/:liveServiceId/comments", postLiveServiceComment);
liveServiceRoutes.put("/:liveServiceId/hands", putLiveServiceHand);
liveServiceRoutes.post("/:liveServiceId/leave", postLiveServiceLeave);
liveServiceRoutes.post("/:liveServiceId/share-screen", postLiveServiceScreenShare);
liveServiceRoutes.post("/:liveServiceId/break", postLiveServiceBreak);
liveServiceRoutes.post("/:liveServiceId/disable", disableLiveServiceRoom);
liveServiceRoutes.post("/:liveServiceId/enable", enableLiveServiceRoom);
liveServiceRoutes.delete("/:liveServiceId", deleteLiveServiceRoom);

export default liveServiceRoutes;
