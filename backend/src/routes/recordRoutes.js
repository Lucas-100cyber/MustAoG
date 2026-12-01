import { Router } from "express";
import { getRecords, postRecord } from "../controllers/recordController.js";
import { authenticate } from "../middleware/authenticate.js";

const recordRoutes = Router();

recordRoutes.use(authenticate);
recordRoutes.get("/:section", getRecords);
recordRoutes.post("/:section", postRecord);

export default recordRoutes;
