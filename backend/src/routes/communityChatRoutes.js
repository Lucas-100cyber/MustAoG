import { Router } from "express";
import {
  getCommunityChatGroups,
  getCommunityChatMessages,
  postCommunityChatMessage,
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

export default communityChatRoutes;
