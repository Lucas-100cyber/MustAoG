import { Router } from "express";
import {
  getFeedbackList,
  getMyFeedback,
  patchFeedback,
  postFeedback,
} from "../controllers/feedbackController.js";
import { authenticate } from "../middleware/authenticate.js";

const feedbackRoutes = Router();

feedbackRoutes.use(authenticate);
feedbackRoutes.post("/", postFeedback);
feedbackRoutes.get("/mine", getMyFeedback);
feedbackRoutes.get("/", getFeedbackList);
feedbackRoutes.patch("/:feedbackId", patchFeedback);

export default feedbackRoutes;
