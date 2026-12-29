import { Router } from "express";
import authRoutes from "./authRoutes.js";
import healthRoutes from "./healthRoutes.js";
import recordRoutes from "./recordRoutes.js";
import communityRoutes from "./communityRoutes.js";
import activityRegistrationRoutes from "./activityRegistrationRoutes.js";
import serviceEngagementRoutes from "./serviceEngagementRoutes.js";
import birthdayRoutes from "./birthdayRoutes.js";
import pushRoutes from "./pushRoutes.js";

const apiRoutes = Router();

apiRoutes.use("/health", healthRoutes);
apiRoutes.use("/auth", authRoutes);
apiRoutes.use("/records", recordRoutes);
apiRoutes.use("/community", communityRoutes);
apiRoutes.use("/activity-registrations", activityRegistrationRoutes);
apiRoutes.use("/service-engagement", serviceEngagementRoutes);
apiRoutes.use("/birthdays", birthdayRoutes);
apiRoutes.use("/push", pushRoutes);

export default apiRoutes;
