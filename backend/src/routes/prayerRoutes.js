import { Router } from "express";
import { getPrayerPartner } from "../controllers/gameController.js";
import { authenticate } from "../middleware/authenticate.js";

const prayerRoutes = Router();

prayerRoutes.use(authenticate);
prayerRoutes.get("/partner", getPrayerPartner);

export default prayerRoutes;
