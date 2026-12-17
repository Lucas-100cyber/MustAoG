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
].filter(Boolean);

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
}));
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());
app.use("/api/v1", apiRoutes);
app.use(notFound);
app.use(errorHandler);
console.log('frontend origin : ', process.env.FRONTEND_ORIGIN);


export default app;
