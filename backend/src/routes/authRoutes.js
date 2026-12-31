import { Router } from "express";
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
  updateCurrentUser,
  changePassword,
  deleteCurrentUser,
  listUsers,
  listTodaysBirthdays,
} from "../controllers/authController.js";
import { authenticate } from "../middleware/authenticate.js";
import { createRateLimit } from "../middleware/rateLimit.js";
import {
  forgotPassword,
  resetPassword,
} from "../controllers/passwordResetController.js";

const authRoutes = Router();
const loginLimit = createRateLimit({
  max: 100,
  message: "Too many sign-in attempts. Please wait and try again.",
});
const registerLimit = createRateLimit({
  max: 60,
  message: "Too many registration attempts. Please wait and try again.",
});
const resetLimit = createRateLimit({
  max: 30,
  message: "Too many password reset attempts. Please wait and try again.",
});

authRoutes.post("/login", loginLimit, loginUser);
authRoutes.post("/register", registerLimit, registerUser);
authRoutes.post("/forgot-password", resetLimit, forgotPassword);
authRoutes.post("/reset-password", resetLimit, resetPassword);
authRoutes.get("/me", authenticate, getCurrentUser);
authRoutes.patch("/me", authenticate, updateCurrentUser);
authRoutes.patch("/password", authenticate, changePassword);
authRoutes.delete("/me", authenticate, deleteCurrentUser);
authRoutes.get("/users", authenticate, listUsers);
authRoutes.get("/birthdays/today", authenticate, listTodaysBirthdays);
authRoutes.post("/logout", authenticate, logoutUser);

export default authRoutes;
