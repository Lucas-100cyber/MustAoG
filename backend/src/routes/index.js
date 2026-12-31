import { Router } from "express";
import authRoutes from "./authRoutes.js";
import healthRoutes from "./healthRoutes.js";
import recordRoutes from "./recordRoutes.js";
import communityRoutes from "./communityRoutes.js";
import activityRegistrationRoutes from "./activityRegistrationRoutes.js";
import serviceEngagementRoutes from "./serviceEngagementRoutes.js";
import birthdayRoutes from "./birthdayRoutes.js";
import pushRoutes from "./pushRoutes.js";
import cellRoutes from "./cellRoutes.js";
import churchLeadershipRoutes from "./churchLeadershipRoutes.js";
import memberActivityRoutes from "./memberActivityRoutes.js";
import communityChatRoutes from "./communityChatRoutes.js";
import adminRoutes from "./adminRoutes.js";
import departmentRoutes from "./departmentRoutes.js";
import exportRoutes from "./exportRoutes.js";
import personalRoutes from "./personalRoutes.js";

const apiRoutes = Router();

apiRoutes.use("/health", healthRoutes);
apiRoutes.use("/auth", authRoutes);
apiRoutes.use("/records", recordRoutes);
apiRoutes.use("/community", communityRoutes);
apiRoutes.use("/activity-registrations", activityRegistrationRoutes);
apiRoutes.use("/service-engagement", serviceEngagementRoutes);
apiRoutes.use("/birthdays", birthdayRoutes);
apiRoutes.use("/push", pushRoutes);
apiRoutes.use("/cells", cellRoutes);
apiRoutes.use("/church-leadership", churchLeadershipRoutes);
apiRoutes.use("/member-activity", memberActivityRoutes);
apiRoutes.use("/community-chat", communityChatRoutes);
apiRoutes.use("/admin", adminRoutes);
apiRoutes.use("/departments", departmentRoutes);
apiRoutes.use("/exports", exportRoutes);
apiRoutes.use("/personal", personalRoutes);

export default apiRoutes;
