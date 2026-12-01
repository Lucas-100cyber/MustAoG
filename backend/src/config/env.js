import "dotenv/config";

import { randomBytes } from "node:crypto";

const port = Number.parseInt(process.env.PORT || "4000", 10);
const databasePort = Number.parseInt(process.env.DB_PORT || "3306", 10);
const jwtSecret = process.env.JWT_SECRET;

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid TCP port between 1 and 65535.");
}

if (!Number.isInteger(databasePort) || databasePort < 1 || databasePort > 65535) {
  throw new Error("DB_PORT must be a valid TCP port between 1 and 65535.");
}

if (process.env.NODE_ENV === "production" && (!jwtSecret || jwtSecret.length < 32)) {
  throw new Error("JWT_SECRET must be configured with at least 32 characters in production.");
}

export const env = {
  port,
  frontendOrigin: process.env.FRONTEND_ORIGIN || "http://localhost:5173",
  jwtSecret: jwtSecret || randomBytes(48).toString("base64url"),
  isProduction: process.env.NODE_ENV === "production",
  sessionCookieName: "must_aog_session",
  database: {
    host: process.env.DB_HOST || "127.0.0.1",
    port: databasePort,
    user: process.env.DB_USER || "must_aog",
    password: process.env.DB_PASSWORD || "",
    name: process.env.DB_NAME || "MAGOS",
  },
};
