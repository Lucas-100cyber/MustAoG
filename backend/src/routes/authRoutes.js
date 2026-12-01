import { Router } from "express";
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from "../controllers/authController.js";
import { authenticate } from "../middleware/authenticate.js";

const authRoutes = Router();

authRoutes.post("/login", loginUser);
authRoutes.post("/register", registerUser);
authRoutes.get("/me", authenticate, getCurrentUser);
authRoutes.post("/logout", authenticate, logoutUser);

export default authRoutes;
