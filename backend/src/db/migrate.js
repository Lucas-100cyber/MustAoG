import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const migrationsDirectory = new URL("./migrations/", import.meta.url);

export async function migrateDatabase(database) {
  if (!database) {
    throw new Error("migrateDatabase requires a database connection pool.");
  }

  await database.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name VARCHAR(190) NOT NULL PRIMARY KEY,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const files = (await readdir(fileURLToPath(migrationsDirectory)))
    .filter((file) => file.endsWith(".sql"))
    .sort();
  let appliedCount = 0;

  for (const file of files) {
    const migrationName = file.replace(/\.sql$/, "");
    const [applied] = await database.execute(
      "SELECT name FROM schema_migrations WHERE name = ?",
      [migrationName],
    );

    if (applied.length > 0) continue;

    const migrationPath = new URL(file, migrationsDirectory);
    const migration = await readFile(fileURLToPath(migrationPath), "utf8");
    const statements = migration
      .split(";")
      .map((statement) => statement.trim())
      .filter(Boolean);
    for (const statement of statements) {
      await database.query(statement);
    }
    await database.execute("INSERT INTO schema_migrations (name) VALUES (?)", [
      migrationName,
    ]);
    appliedCount += 1;
  }

  return appliedCount > 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { default: pool } = await import("./pool.js");
  try {
    const applied = await migrateDatabase(pool);
    console.log(applied ? "Database migration applied." : "Database is up to date.");
  } catch (error) {
    console.error("Database migration failed.", error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
