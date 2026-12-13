import { Router } from "express";
import authRoutes from "./authRoutes.js";
import healthRoutes from "./healthRoutes.js";
import recordRoutes from "./recordRoutes.js";
import communityRoutes from "./communityRoutes.js";
import activityRegistrationRoutes from "./activityRegistrationRoutes.js";

const apiRoutes = Router();

apiRoutes.use("/health", healthRoutes);
apiRoutes.use("/auth", authRoutes);
apiRoutes.use("/records", recordRoutes);
apiRoutes.use("/community", communityRoutes);
apiRoutes.use("/activity-registrations", activityRegistrationRoutes);

export default apiRoutes;
