import { Router } from "express";
import {
  getBirthdayRecordComments,
  getBirthdayRecordEngagement,
  likeBirthdayRecord,
  postBirthdayRecordComment,
  unlikeBirthdayRecord,
} from "../controllers/birthdayRecordEngagementController.js";
import {
  getActiveBirthdays,
  getBirthdayPostComments,
  likeBirthdayPost,
  postBirthdayComment,
  updateBirthdayPostController,
  deleteBirthdayPostController,
  unlikeBirthdayPost,
} from "../controllers/birthdayController.js";
import { authenticate } from "../middleware/authenticate.js";

const birthdayRoutes = Router();

birthdayRoutes.use(authenticate);
birthdayRoutes.get("/active", getActiveBirthdays);
birthdayRoutes.get("/records/engagement", getBirthdayRecordEngagement);
birthdayRoutes.put("/records/:recordId/like", likeBirthdayRecord);
birthdayRoutes.delete("/records/:recordId/like", unlikeBirthdayRecord);
birthdayRoutes.get("/records/:recordId/comments", getBirthdayRecordComments);
birthdayRoutes.post("/records/:recordId/comments", postBirthdayRecordComment);
birthdayRoutes.patch("/:postId", updateBirthdayPostController);
birthdayRoutes.delete("/:postId", deleteBirthdayPostController);
birthdayRoutes.get("/:postId/comments", getBirthdayPostComments);
birthdayRoutes.post("/:postId/comments", postBirthdayComment);
birthdayRoutes.put("/:postId/like", likeBirthdayPost);
birthdayRoutes.delete("/:postId/like", unlikeBirthdayPost);

export default birthdayRoutes;
