import { Router } from "express";
import {
  addCellMemberController,
  adminDeleteCellCommentController,
  adminDeleteCellPostController,
  assignCellLeadersController,
  broadcastToCellController,
  createCellController,
  createCellContributionController,
  createCellEventController,
  createCellPostCommentController,
  createCellPostController,
  deleteCellController,
  deleteCellCommentController,
  deleteCellEventController,
  deleteCellPostController,
  getCellAdminContributionsController,
  getCellAdminOverview,
  getCellAssignmentCandidatesController,
  getCellPostComments,
  getMyCell,
  removeCellMemberController,
  renameCellController,
  updateCellEventController,
  updateCellPostController,
} from "../controllers/cellController.js";
import { authenticate } from "../middleware/authenticate.js";

const cellRoutes = Router();

cellRoutes.use(authenticate);
cellRoutes.get("/mine", getMyCell);
cellRoutes.post("/mine/posts", createCellPostController);
cellRoutes.patch("/mine/posts/:postId", updateCellPostController);
cellRoutes.delete("/mine/posts/:postId", deleteCellPostController);
cellRoutes.post("/mine/events", createCellEventController);
cellRoutes.patch("/mine/events/:eventId", updateCellEventController);
cellRoutes.delete("/mine/events/:eventId", deleteCellEventController);
cellRoutes.post("/mine/contributions", createCellContributionController);
cellRoutes.get("/posts/:postId/comments", getCellPostComments);
cellRoutes.post("/posts/:postId/comments", createCellPostCommentController);
cellRoutes.delete(
  "/posts/:postId/comments/:commentId",
  deleteCellCommentController,
);
cellRoutes.get("/admin", getCellAdminOverview);
cellRoutes.get("/admin/members", getCellAssignmentCandidatesController);
cellRoutes.post("/admin/cells", createCellController);
cellRoutes.patch("/admin/cells/:cellId", renameCellController);
cellRoutes.delete("/admin/cells/:cellId", deleteCellController);
cellRoutes.post("/admin/cells/:cellId/members", addCellMemberController);
cellRoutes.delete(
  "/admin/cells/:cellId/members/:userId",
  removeCellMemberController,
);
cellRoutes.get(
  "/admin/cells/:cellId/contributions",
  getCellAdminContributionsController,
);
cellRoutes.delete(
  "/admin/cells/:cellId/posts/:postId",
  adminDeleteCellPostController,
);
cellRoutes.delete(
  "/admin/cells/:cellId/posts/:postId/comments/:commentId",
  adminDeleteCellCommentController,
);
cellRoutes.put("/admin/cells/:cellId/leaders", assignCellLeadersController);
cellRoutes.post("/admin/cells/:cellId/notifications", broadcastToCellController);

export default cellRoutes;
