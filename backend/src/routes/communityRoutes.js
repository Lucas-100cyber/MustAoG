import { Router } from "express";
import {
  createAcademicSemesterController,
  getAcademicSemesters,
  getCommunityOverview,
} from "../controllers/communityController.js";
import { authenticate } from "../middleware/authenticate.js";

const communityRoutes = Router();

communityRoutes.get("/overview", getCommunityOverview);
communityRoutes.get("/semesters", getAcademicSemesters);
communityRoutes.post("/semesters", authenticate, createAcademicSemesterController);

export default communityRoutes;
