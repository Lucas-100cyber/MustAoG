import { Router } from "express";
import { getCommunityOverview } from "../controllers/communityController.js";

const communityRoutes = Router();

communityRoutes.get("/overview", getCommunityOverview);

export default communityRoutes;
