import cors from "cors";
import cookieParser from "cookie-parser";
import express from "express";
import dotenv from "dotenv";
dotenv.config({ path: new URL("../.env", import.meta.url) });
import { errorHandler } from "./middleware/errorHandler.js";
import { notFound } from "./middleware/notFound.js";
import apiRoutes from "./routes/index.js";

const app = express();

function normalizeOrigin(origin) {
  return typeof origin === "string"
    ? origin.trim().replace(/\/+$/, "").toLowerCase()
    : "";
}

function parseOriginList(value) {
  return String(value || "")
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);
}

const allowedOrigins = [
  "http://localhost",
  "https://localhost",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://127.0.0.1:5173",
  "capacitor://localhost",
  "ionic://localhost",
  "https://must-aog-frontend.onrender.com",
  ...parseOriginList(process.env.FRONTEND_ORIGIN),
  ...parseOriginList(process.env.ALLOWED_ORIGINS),
].filter((origin, index, list) => list.indexOf(origin) === index);

function requestOwnOrigins(request) {
  const hosts = [request.get("x-forwarded-host"), request.get("host")]
    .flatMap((value) => String(value || "").split(","))
    .map((value) => value.trim())
    .filter(Boolean);
  const protocols = [request.get("x-forwarded-proto"), request.protocol]
    .flatMap((value) => String(value || "").split(","))
    .map((value) => value.trim().replace(/:$/, "").toLowerCase())
    .filter((value) => value === "http" || value === "https");
  const origins = [];
  for (const host of hosts) {
    for (const protocol of protocols) {
      origins.push(normalizeOrigin(`${protocol}://${host}`));
    }
  }
  return origins;
}

function isLoopbackOrigin(origin) {
  try {
    const parsed = new URL(normalizeOrigin(origin));
    if (parsed.protocol === "capacitor:" || parsed.protocol === "ionic:") {
      return parsed.hostname === "localhost";
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }
    if (["localhost", "127.0.0.1", "0.0.0.0", "[::1]", "::1"].includes(parsed.hostname)) {
      return true;
    }
    if (process.env.NODE_ENV === "production") return false;
    return (
      /^10\./.test(parsed.hostname) ||
      /^192\.168\./.test(parsed.hostname) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(parsed.hostname) ||
      parsed.hostname.endsWith(".local")
    );
  } catch {
    return false;
  }
}

function isAllowedOrigin(origin, request = null) {
  const normalized = normalizeOrigin(origin);
  if (!normalized) return false;
  if (allowedOrigins.includes(normalized)) return true;
  if (isLoopbackOrigin(normalized)) return true;
  if (request && requestOwnOrigins(request).includes(normalized)) return true;
  return false;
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
  const authorization = request.get("authorization");
  if (
    typeof authorization === "string" &&
    authorization.toLowerCase().startsWith("bearer ")
  ) {
    return next();
  }
  const originHeader = request.get("origin");
  if (!originHeader) return next();
  if (isAllowedOrigin(originHeader, request)) return next();
  if (process.env.NODE_ENV !== "test") {
    console.warn(
      `Blocked request origin: ${originHeader}. Allowed origins: ${allowedOrigins.join(", ")} (plus loopback and same-origin)`,
    );
  }
  return response.status(403).json({ error: "Request origin is not allowed." });
});

app.use(cors({
  origin(origin, callback) {
    if (!origin || isAllowedOrigin(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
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
