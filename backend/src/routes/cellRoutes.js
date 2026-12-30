import { Router } from "express";
import {
  assignCellLeadersController,
  broadcastToCellController,
  createCellContributionController,
  createCellEventController,
  createCellPostCommentController,
  createCellPostController,
  getCellAdminOverview,
  getCellPostComments,
  getMyCell,
} from "../controllers/cellController.js";
import { authenticate } from "../middleware/authenticate.js";

const cellRoutes = Router();

cellRoutes.use(authenticate);
cellRoutes.get("/mine", getMyCell);
cellRoutes.post("/mine/posts", createCellPostController);
cellRoutes.post("/mine/events", createCellEventController);
cellRoutes.post("/mine/contributions", createCellContributionController);
cellRoutes.get("/posts/:postId/comments", getCellPostComments);
cellRoutes.post("/posts/:postId/comments", createCellPostCommentController);
cellRoutes.get("/admin", getCellAdminOverview);
cellRoutes.put("/admin/cells/:cellId/leaders", assignCellLeadersController);
cellRoutes.post("/admin/cells/:cellId/notifications", broadcastToCellController);

export default cellRoutes;
