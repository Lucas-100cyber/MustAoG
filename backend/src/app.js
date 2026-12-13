import cors from "cors";
import cookieParser from "cookie-parser";
import express from "express";
import dotenv from "dotenv";
dotenv.config({ path: new URL("../.env", import.meta.url) });
import { errorHandler } from "./middleware/errorHandler.js";
import { notFound } from "./middleware/notFound.js";
import apiRoutes from "./routes/index.js";

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_ORIGIN ,
  credentials: true,
}));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use("/api/v1", apiRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;
