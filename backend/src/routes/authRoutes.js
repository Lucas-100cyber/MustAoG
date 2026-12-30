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

const authRoutes = Router();

authRoutes.post("/login", loginUser);
authRoutes.post("/register", registerUser);
authRoutes.get("/me", authenticate, getCurrentUser);
authRoutes.patch("/me", authenticate, updateCurrentUser);
authRoutes.patch("/password", authenticate, changePassword);
authRoutes.delete("/me", authenticate, deleteCurrentUser);
authRoutes.get("/users", authenticate, listUsers);
authRoutes.get("/birthdays/today", authenticate, listTodaysBirthdays);
authRoutes.post("/logout", authenticate, logoutUser);

export default authRoutes;
