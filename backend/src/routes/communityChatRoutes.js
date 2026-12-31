import { Router } from "express";
import {
  deleteCommunityChatMessageController,
  getCommunityChatGroups,
  getCommunityChatMessages,
  getCommunityChatReportsController,
  markCommunityChatReadController,
  postCommunityChatMessage,
  reportCommunityChatMessageController,
  resolveCommunityChatReportController,
} from "../controllers/communityChatController.js";
import { authenticate } from "../middleware/authenticate.js";

const communityChatRoutes = Router();

communityChatRoutes.use(authenticate);
communityChatRoutes.get("/groups", getCommunityChatGroups);
communityChatRoutes.get(
  "/groups/:scopeType/:scopeValue/messages",
  getCommunityChatMessages,
);
communityChatRoutes.post(
  "/groups/:scopeType/:scopeValue/messages",
  postCommunityChatMessage,
);
communityChatRoutes.post(
  "/groups/:scopeType/:scopeValue/read",
  markCommunityChatReadController,
);
communityChatRoutes.delete(
  "/groups/:scopeType/:scopeValue/messages/:messageId",
  deleteCommunityChatMessageController,
);
communityChatRoutes.post(
  "/messages/:messageId/report",
  reportCommunityChatMessageController,
);
communityChatRoutes.get("/reports", getCommunityChatReportsController);
communityChatRoutes.patch(
  "/reports/:reportId/resolve",
  resolveCommunityChatReportController,
);

export default communityChatRoutes;
