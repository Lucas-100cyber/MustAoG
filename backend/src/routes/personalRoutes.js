import { Router } from "express";
import {
  getPersonalData,
  putPersonalData,
} from "../controllers/personalController.js";
import { authenticate } from "../middleware/authenticate.js";

const personalRoutes = Router();

personalRoutes.use(authenticate);
personalRoutes.get("/:kind", getPersonalData);
personalRoutes.put("/:kind", putPersonalData);

export default personalRoutes;
