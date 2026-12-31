import mysql from "mysql2/promise";
import dotenv from "dotenv";
import { readFile } from "node:fs/promises";
import { migrateDatabase } from "../src/db/migrate.js";

const args = new Set(process.argv.slice(2));
const shouldMigrate = args.has("--migrate");
const shouldMerge = args.has("--merge");

const localConfig = dotenv.parse(await readFile(".env"));
const cloudConfig = dotenv.parse(await readFile(".env.tidb"));

const local = mysql.createPool({
  host: localConfig.DB_HOST,
  port: Number(localConfig.DB_PORT || 3306),
  user: localConfig.DB_USER,
  password: localConfig.DB_PASSWORD,
  database: localConfig.DB_NAME,
  charset: "utf8mb4",
  dateStrings: true,
});

const cloud = mysql.createPool({
  host: cloudConfig.DB_HOST,
  port: Number(cloudConfig.DB_PORT || 4000),
  user: cloudConfig.DB_USER,
  password: cloudConfig.DB_PASSWORD,
  database: cloudConfig.DB_NAME,
  charset: "utf8mb4",
  dateStrings: true,
  ssl: { minVersion: "TLSv1.2" },
});

const tableOrder = [
  "users",
  "user_departments",
  "role_records",
  "cells",
  "cell_leaders",
  "cell_events",
  "cell_posts",
  "cell_post_comments",
  "cell_broadcasts",
  "cell_contributions",
  "service_registrations",
  "service_likes",
  "service_comments",
  "birthday_posts",
  "birthday_post_likes",
  "birthday_post_comments",
  "birthday_record_likes",
  "birthday_record_comments",
  "birthday_push_jobs",
  "push_subscriptions",
  "church_leadership_history",
  "member_activity_days",
  "member_service_attendance",
  "community_chat_messages",
  "record_archive_items",
  "service_semester_logs",
  "academic_semesters",
  "member_learning_stats",
  "member_learning_game_stats",
];

const cellDependentTables = [
  "cell_leaders",
  "cell_events",
  "cell_posts",
  "cell_post_comments",
  "cell_broadcasts",
  "cell_contributions",
];

async function listBaseTables(pool) {
  const [rows] = await pool.query("SHOW FULL TABLES");
  return rows
    .filter((row) => Object.values(row)[1] === "BASE TABLE")
    .map((row) => Object.values(row)[0]);
}

async function getColumns(pool, table) {
  const [rows] = await pool.query(`SHOW COLUMNS FROM \`${table}\``);
  return rows;
}

async function getPrimaryKeyColumns(pool, table) {
  const [rows] = await pool.query(`SHOW INDEX FROM \`${table}\``);
  return rows
    .filter((row) => row.Key_name === "PRIMARY")
    .sort((a, b) => a.Seq_in_index - b.Seq_in_index)
    .map((row) => row.Column_name);
}

async function countRows(pool, table) {
  const [[row]] = await pool.query(
    `SELECT COUNT(*) AS total FROM \`${table}\``
  );
  return Number(row.total);
}

function toSqlValue(value) {
  if (value !== null && typeof value === "object" && !Buffer.isBuffer(value)) {
    return JSON.stringify(value);
  }
  return value;
}

let connection;

try {
  if (cloudConfig.DB_NAME !== "maog") {
    throw new Error("Destination database must be maog.");
  }

  if (localConfig.DB_HOST === cloudConfig.DB_HOST) {
    throw new Error("Source and destination hosts must be different.");
  }

  if (shouldMigrate) {
    console.log("Applying migrations to the destination database...");
    const applied = await migrateDatabase(cloud);
    console.log(
      applied
        ? "Destination migrations applied."
        : "Destination migrations already up to date."
    );
  }

  const localTableSet = new Set(await listBaseTables(local));
  const cloudTableSet = new Set(await listBaseTables(cloud));
  localTableSet.delete("schema_migrations");

  const tables = [
    ...tableOrder.filter((table) => localTableSet.has(table)),
    ...[...localTableSet]
      .filter((table) => !tableOrder.includes(table))
      .sort(),
  ];

  const schema = {};
  const sourceData = {};

  for (const table of tables) {
    if (!cloudTableSet.has(table)) {
      throw new Error(
        `Destination table ${table} is missing. Run with --migrate first.`
      );
    }

    const localColumns = await getColumns(local, table);
    const cloudColumns = await getColumns(cloud, table);
    const cloudColumnNames = new Set(cloudColumns.map((column) => column.Field));
    const missingColumns = localColumns
      .map((column) => column.Field)
      .filter((column) => !cloudColumnNames.has(column));

    if (missingColumns.length > 0) {
      throw new Error(
        `Destination table ${table} is missing columns: ${missingColumns.join(", ")}. Run with --migrate first.`
      );
    }

    const columns = localColumns.map((column) => column.Field);
    const primaryKey = await getPrimaryKeyColumns(local, table);
    const destinationCount = await countRows(cloud, table);

    if (!shouldMerge && destinationCount !== 0) {
      throw new Error(
        `Destination table ${table} is not empty. Re-run with --merge to upsert local rows while preserving destination-only rows.`
      );
    }

    const [rows] = await local.query(
      `SELECT ${columns.map((column) => `\`${column}\``).join(", ")} FROM \`${table}\``
    );

    schema[table] = {
      columns,
      primaryKey,
      updateColumns: columns.filter((column) => !primaryKey.includes(column)),
    };
    sourceData[table] = rows;

    console.log(
      `${table}: ${rows.length} source rows, ${destinationCount} destination rows`
    );
  }

  // Cell rows were recreated with a different ID order on the destination.
  // Replace the cell catalogue when both sides contain the same cell names so
  // local cell IDs stay aligned with local leaders, events, and posts.
  const [localCells] = await local.query("SELECT id, name FROM cells ORDER BY id");
  const [cloudCells] = await cloud.query("SELECT id, name FROM cells ORDER BY id");
  const localCellNames = new Set(localCells.map((cell) => cell.name));
  const cloudCellNames = new Set(cloudCells.map((cell) => cell.name));
  const sameCellNames =
    localCellNames.size === cloudCellNames.size &&
    [...localCellNames].every((name) => cloudCellNames.has(name));
  const cellIdsAligned =
    localCells.length === cloudCells.length &&
    localCells.every(
      (cell, index) => String(cell.id) === String(cloudCells[index]?.id)
    ) &&
    localCells.every(
      (cell, index) => cell.name === cloudCells[index]?.name
    );

  if (!sameCellNames) {
    throw new Error(
      "Source and destination cell names differ. Resolve cells manually before syncing."
    );
  }

  if (!cellIdsAligned) {
    for (const table of cellDependentTables) {
      if (cloudTableSet.has(table) && (await countRows(cloud, table)) > 0) {
        throw new Error(
          `Destination table ${table} has rows; refusing to replace cell IDs.`
        );
      }
    }

    const [historyRows] = await cloud.query(
      "SELECT COUNT(*) AS total FROM church_leadership_history WHERE cell_id IS NOT NULL"
    );
    if (Number(historyRows[0].total) > 0) {
      throw new Error(
        "Destination leadership history references cell IDs; refusing to replace cell IDs."
      );
    }
  }

  connection = await cloud.getConnection();
  await connection.query("SET FOREIGN_KEY_CHECKS = 0");

  try {
    await connection.beginTransaction();

    if (!cellIdsAligned) {
      await connection.query("DELETE FROM cells");
      console.log("Cleared destination cells to align cell IDs.");
    }

    for (const table of tables) {
      const rows = sourceData[table];

      if (rows.length === 0) continue;

      const { columns, updateColumns } = schema[table];
      const columnSQL = columns.map((column) => `\`${column}\``).join(", ");
      const placeholders = columns.map(() => "?").join(", ");
      const updateSQL = updateColumns
        .map((column) => `\`${column}\` = VALUES(\`${column}\`)`)
        .join(", ");

      const sql = `
        INSERT INTO \`${table}\` (${columnSQL})
        VALUES (${placeholders})
        ${updateSQL ? `ON DUPLICATE KEY UPDATE ${updateSQL}` : ""}
      `;

      for (const row of rows) {
        await connection.execute(
          sql,
          columns.map((column) => toSqlValue(row[column]))
        );
      }

      console.log(`Synced ${rows.length} rows into ${table}.`);
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    await connection.query("SET FOREIGN_KEY_CHECKS = 1");
  }

  console.log("\nData transfer completed successfully.");

  for (const table of tables) {
    console.log(`${table}: ${await countRows(cloud, table)} destination rows`);
  }
} catch (error) {
  console.error("\nData transfer failed:", error.message);
  process.exitCode = 1;
} finally {
  if (connection) connection.release();

  await Promise.all([
    local.end(),
    cloud.end(),
  ]);
}
