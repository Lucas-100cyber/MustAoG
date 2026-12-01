import app from "./app.js";
import { env } from "./config/env.js";
import pool from "./db/pool.js";
import { migrateDatabase } from "./db/migrate.js";

try {
  await pool.query("SELECT 1");
  await migrateDatabase();
  app.listen(env.port, () => {
    console.log(`MUST AoG API listening on port ${env.port}.`);
  });
} catch (error) {
  console.error("API startup failed. Check the MySQL configuration and database.", error);
  await pool.end();
  process.exitCode = 1;
}
