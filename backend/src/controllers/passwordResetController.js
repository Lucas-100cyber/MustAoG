import bcrypt from "bcryptjs";
import {
  createPasswordResetToken,
  deliverPasswordResetEmail,
  isPasswordResetEmailConfigured,
  resetPasswordWithToken,
} from "../services/passwordReset.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function forgotPassword(request, response) {
  const email =
    typeof request.body?.email === "string"
      ? request.body.email.trim().toLowerCase()
      : "";
  if (!email || !emailPattern.test(email) || email.length > 254) {
    return response.status(400).json({ error: "Enter a valid email address." });
  }

  let devResetUrl;
  try {
    const reset = await createPasswordResetToken(email);
    if (reset) {
      const fallbackBaseUrl =
        process.env.NODE_ENV === "production"
          ? "https://must-aog-frontend.onrender.com"
          : "http://localhost:5173";
      const baseUrl = (
        process.env.PASSWORD_RESET_URL_BASE ||
        process.env.FRONTEND_ORIGIN ||
        fallbackBaseUrl
      ).replace(/\/+$/, "");
      const resetUrl = `${baseUrl}/reset-password?token=${reset.token}`;
      await deliverPasswordResetEmail({
        to: reset.user.email,
        fullName: reset.user.fullName,
        resetUrl,
      });
      if (
        process.env.NODE_ENV !== "production" ||
        process.env.EXPOSE_PASSWORD_RESET_TOKEN === "true"
      ) {
        devResetUrl = resetUrl;
      }
    }
  } catch (error) {
    console.error("Password reset request failed.", error);
  }

  const emailDeliveryConfigured = isPasswordResetEmailConfigured();
  return response.status(200).json({
    data: {
      sent: true,
      emailDeliveryConfigured,
      ...(devResetUrl ? { devResetUrl } : {}),
    },
    message: emailDeliveryConfigured
      ? "If that email belongs to an active account, a password reset link has been sent."
      : "If that email belongs to an active account, a password reset link has been prepared, but email delivery is not configured on this server yet.",
  });
}

export async function resetPassword(request, response) {
  const token =
    typeof request.body?.token === "string" ? request.body.token.trim() : "";
  const newPassword = request.body?.newPassword;
  if (
    typeof newPassword !== "string" ||
    newPassword.length < 8 ||
    Buffer.byteLength(newPassword, "utf8") > 72
  ) {
    return response.status(400).json({
      error: "New password must be at least 8 characters and at most 72 bytes.",
    });
  }
  const passwordHash = await bcrypt.hash(newPassword, 12);
  const result = await resetPasswordWithToken(token, newPassword, passwordHash);
  if (result.invalid) {
    return response.status(400).json({
      error: "This reset link is invalid or has expired. Request a new one.",
    });
  }
  return response.status(200).json({
    data: { reset: true },
    message: "Password reset successfully. You can sign in with your new password.",
  });
}
