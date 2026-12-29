import { createHash } from "node:crypto";
import pool from "../db/pool.js";

function subscriptionKey(value) {
  return createHash("sha256").update(value).digest("hex");
}

export async function savePushSubscription(userId, platform, subscriptionData) {
  const identity =
    platform === "web" ? subscriptionData.endpoint : subscriptionData.token;
  const key = subscriptionKey(identity);
  await pool.execute(
    `INSERT INTO push_subscriptions
       (user_id, platform, subscription_key, subscription_data)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       subscription_data = VALUES(subscription_data),
       updated_at = CURRENT_TIMESTAMP`,
    [userId, platform, key, JSON.stringify(subscriptionData)],
  );
  return { platform, subscriptionKey: key };
}

export async function deletePushSubscription(
  userId,
  platform,
  subscriptionData,
) {
  const identity =
    platform === "web" ? subscriptionData.endpoint : subscriptionData.token;
  const key = subscriptionKey(identity);
  const [result] = await pool.execute(
    `DELETE FROM push_subscriptions
     WHERE user_id = ? AND platform = ? AND subscription_key = ?`,
    [userId, platform, key],
  );
  return result.affectedRows > 0;
}

export async function listPushSubscriptions(userId = null) {
  const [rows] = userId
    ? await pool.execute(
        `SELECT id, user_id, platform, subscription_data
         FROM push_subscriptions WHERE user_id = ?`,
        [userId],
      )
    : await pool.execute(
        `SELECT id, user_id, platform, subscription_data
         FROM push_subscriptions`,
      );
  return rows.map((row) => ({
    id: String(row.id),
    userId: String(row.user_id),
    platform: row.platform,
    subscription: row.subscription_data,
  }));
}

export async function listUserPushPlatforms(userId) {
  const [rows] = await pool.execute(
    `SELECT DISTINCT platform
     FROM push_subscriptions
     WHERE user_id = ?`,
    [userId],
  );
  return rows.map((row) => row.platform);
}

export async function removePushSubscription(id) {
  await pool.execute("DELETE FROM push_subscriptions WHERE id = ?", [id]);
}
