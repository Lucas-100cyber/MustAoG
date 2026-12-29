
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config({ path: new URL("../../.env", import.meta.url) });

const databasePort = Number.parseInt(process.env.DB_PORT || "3306", 10);

if (!Number.isInteger(databasePort) || databasePort < 1 || databasePort > 65535) {
  throw new Error("DB_PORT must be a valid TCP port between 1 and 65535.");
}

const useSSL = process.env.DB_SSL === "true";

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: databasePort,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,

  charset: "utf8mb4",
  dateStrings: ["DATE"],
  enableKeepAlive: true,

  ssl: useSSL ? { minVersion: "TLSv1.2" } : undefined,
...(useSSL ? {} : { allowPublicKeyRetrieval: true }),

  flags: ["+FOUND_ROWS"],
});

export default pool;

