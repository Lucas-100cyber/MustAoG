import app from "./app.js";
import pool from "./db/pool.js";
import { migrateDatabase } from "./db/migrate.js";
import { startBirthdayScheduler } from "./services/birthdayScheduler.js";
import { startRecordArchiveScheduler } from "./services/recordArchiveScheduler.js";
import { logPushConfiguration } from "./services/pushDelivery.js";
import dotenv from "dotenv";
dotenv.config({ path: new URL("../.env", import.meta.url) });

const port = Number.parseInt(process.env.PORT || "4000", 10);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid TCP port between 1 and 65535.");
}

try {
  await pool.query("SELECT 1");
  await migrateDatabase(pool);
  logPushConfiguration();
  startBirthdayScheduler();
  startRecordArchiveScheduler();
  app.listen(port, () => {
    console.log(`MustAG API listening on port ${port}.`);
  });
} catch (error) {
  console.error("API startup failed. Check the MySQL configuration and database.", error);
  await pool.end();
  process.exitCode = 1;
}
