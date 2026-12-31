import crypto from "node:crypto";
import pool from "../db/pool.js";

const tokenLifetimeMinutes = 30;

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createPasswordResetToken(email) {
  const [users] = await pool.execute(
    `SELECT id, full_name, email
     FROM users
     WHERE LOWER(email) = LOWER(?) AND status = 'active'
     LIMIT 1`,
    [email],
  );
  const user = users[0];
  if (!user) return null;

  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);

  await pool.execute(
    `UPDATE password_reset_tokens
     SET used_at = UTC_TIMESTAMP()
     WHERE user_id = ? AND used_at IS NULL`,
    [user.id],
  );
  await pool.execute(
    `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
     VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? MINUTE))`,
    [user.id, tokenHash, tokenLifetimeMinutes],
  );

  return {
    token,
    user: {
      id: String(user.id),
      fullName: user.full_name,
      email: user.email,
    },
  };
}

export function isPasswordResetEmailConfigured() {
  return Boolean(
    process.env.RESEND_API_KEY &&
      (process.env.EMAIL_FROM ||
        process.env.RESEND_EMAIL_FROM ||
        process.env.RESEND_FROM),
  );
}

export async function deliverPasswordResetEmail({ to, fullName, resetUrl }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from =
    process.env.EMAIL_FROM ||
    process.env.RESEND_EMAIL_FROM ||
    process.env.RESEND_FROM;

  if (!apiKey || !from) {
    console.warn(
      `Password reset email not sent to ${to}: RESEND_API_KEY and EMAIL_FROM are not configured. Reset link: ${resetUrl}`,
    );
    return { delivered: false, provider: "none", reason: "not_configured" };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: "Reset your MustAG password",
      text: `Hello ${fullName || "there"},\n\nUse this link to reset your MustAG password. It expires in ${tokenLifetimeMinutes} minutes:\n\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Password reset email could not be sent. ${detail}`.trim());
  }

  return { delivered: true, provider: "resend" };
}

export async function resetPasswordWithToken(token, newPassword, passwordHash) {
  if (typeof token !== "string" || token.length < 32 || token.length > 128) {
    return { invalid: true };
  }
  const tokenHash = hashToken(token);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT t.id AS token_id, t.user_id
       FROM password_reset_tokens t
       JOIN users u ON u.id = t.user_id
       WHERE t.token_hash = ?
         AND t.used_at IS NULL
         AND t.expires_at > UTC_TIMESTAMP()
         AND u.status = 'active'
       LIMIT 1
       FOR UPDATE`,
      [tokenHash],
    );
    const reset = rows[0];
    if (!reset) {
      await connection.rollback();
      return { invalid: true };
    }

    await connection.execute(
      `UPDATE users SET password_hash = ? WHERE id = ?`,
      [passwordHash, reset.user_id],
    );
    await connection.execute(
      `UPDATE password_reset_tokens
       SET used_at = UTC_TIMESTAMP()
       WHERE user_id = ? AND used_at IS NULL`,
      [reset.user_id],
    );
    await connection.commit();
    return { userId: String(reset.user_id) };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
