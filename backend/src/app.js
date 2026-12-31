import cors from "cors";
import cookieParser from "cookie-parser";
import express from "express";
import dotenv from "dotenv";
dotenv.config({ path: new URL("../.env", import.meta.url) });
import { errorHandler } from "./middleware/errorHandler.js";
import { notFound } from "./middleware/notFound.js";
import apiRoutes from "./routes/index.js";

const app = express();

const allowedOrigins = [
  "http://localhost",
  "https://localhost",
  "http://localhost:5173",
  process.env.FRONTEND_ORIGIN,
  ...(process.env.ALLOWED_ORIGINS || "").split(","),
]
  .map((origin) => origin?.trim().replace(/\/+$/, ""))
  .filter(Boolean);

function isAllowedOrigin(origin) {
  return allowedOrigins.includes(origin);
}

app.use((request, response, next) => {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("X-Frame-Options", "DENY");
  response.setHeader("Referrer-Policy", "no-referrer");
  response.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  next();
});

app.use((request, response, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return next();
  const originHeader = request.get("origin");
  if (!originHeader) return next();
  const normalized = originHeader.trim().replace(/\/+$/, "");
  if (isAllowedOrigin(normalized)) return next();
  return response.status(403).json({ error: "Request origin is not allowed." });
});

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
}));
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());
app.use("/api/v1", apiRoutes);
app.use(notFound);
app.use(errorHandler);
if (process.env.NODE_ENV !== "test") {
  console.log("frontend origin : ", process.env.FRONTEND_ORIGIN);
}


export default app;
