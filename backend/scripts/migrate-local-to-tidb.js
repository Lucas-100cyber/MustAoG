
import mysql from "mysql2/promise";
import dotenv from "dotenv";
import { readFile } from "node:fs/promises";

const localConfig = dotenv.parse(
  await readFile(".env")
);

const cloudConfig = dotenv.parse(
  await readFile(".env.tidb")
);

const tables = {
  users: [
    "id", "full_name", "email", "phone", "student_id",
    "department", "programme", "year_of_study", "cell_group",
    "date_of_birth", "birthday_photo",
    "birthday_caption", "password_hash", "role", "status",
    "created_at", "updated_at",
  ],

  user_departments: [
    "user_id", "department", "created_at",
  ],

  role_records: [
    "id", "section", "created_by_role", "payload", "created_at",
  ],

  service_registrations: [
    "id", "service_id", "activity_name", "convener_id",
    "convener_name", "member_id", "member_name",
    "member_email", "created_at",
  ],
};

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

let connection;

try {
  if (cloudConfig.DB_NAME !== "maog") {
    throw new Error("Destination database must be maog.");
  }

  if (localConfig.DB_HOST === cloudConfig.DB_HOST) {
    throw new Error("Source and destination hosts must be different.");
  }

  console.log("Checking source and destination...");

  const sourceData = {};

  for (const [table, columns] of Object.entries(tables)) {
    const [sourceRows] = await local.query(
      `SELECT ${columns.map(c => `\`${c}\``).join(", ")} FROM \`${table}\``
    );

    const [destinationCount] = await cloud.query(
      `SELECT COUNT(*) AS total FROM \`${table}\``
    );

    if (Number(destinationCount[0].total) !== 0) {
      throw new Error(
        `Destination table ${table} is not empty. Import cancelled.`
      );
    }

    sourceData[table] = sourceRows;

    console.log(`${table}: ${sourceRows.length} source rows`);
  }

  connection = await cloud.getConnection();
  await connection.beginTransaction();

  for (const [table, columns] of Object.entries(tables)) {
    const rows = sourceData[table];

    if (rows.length === 0) continue;

    const columnSQL = columns.map(c => `\`${c}\``).join(", ");
    const placeholders = columns.map(() => "?").join(", ");

    const sql = `
      INSERT INTO \`${table}\` (${columnSQL})
      VALUES (${placeholders})
    `;

    for (const row of rows) {
      const values = columns.map(column => {
        const value = row[column];

        if (column === "payload" && value !== null) {
          return typeof value === "string"
            ? value
            : JSON.stringify(value);
        }

        return value;
      });

      await connection.execute(sql, values);
    }

    console.log(`Imported ${rows.length} rows into ${table}.`);
  }

  await connection.commit();

  console.log("\nData transfer completed successfully.");

  for (const table of Object.keys(tables)) {
    const [rows] = await cloud.query(
      `SELECT COUNT(*) AS total FROM \`${table}\``
    );

    console.log(`${table}: ${rows[0].total} cloud rows`);
  }

} catch (error) {
  if (connection) {
    await connection.rollback();
  }

  console.error("\nData transfer failed:", error.message);
  process.exitCode = 1;

} finally {
  if (connection) connection.release();

  await Promise.all([
    local.end(),
    cloud.end(),
  ]);
}
