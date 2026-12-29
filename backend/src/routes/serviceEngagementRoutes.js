import { Router } from "express";
import {
  getServiceComments,
  getServiceEngagement,
  likeService,
  postServiceComment,
  unlikeService,
} from "../controllers/serviceEngagementController.js";
import { authenticate } from "../middleware/authenticate.js";

const serviceEngagementRoutes = Router();

serviceEngagementRoutes.use(authenticate);
serviceEngagementRoutes.get("/", getServiceEngagement);
serviceEngagementRoutes.put("/:serviceId/like", likeService);
serviceEngagementRoutes.delete("/:serviceId/like", unlikeService);
serviceEngagementRoutes.get("/:serviceId/comments", getServiceComments);
serviceEngagementRoutes.post("/:serviceId/comments", postServiceComment);

export default serviceEngagementRoutes;
