
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { findActiveUserById } from "../models/userRepository.js";

dotenv.config({ path: new URL("../../.env", import.meta.url) });

const sessionCookieName = "must_aog_session";

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET must be configured.");
}

export async function authenticate(request, response, next) {
  const authHeader = request.headers.authorization;

  const bearerToken =
    typeof authHeader === "string" &&
    authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : null;

  const token =
    bearerToken || request.cookies?.[sessionCookieName];

  if (!token) {
    return response.status(401).json({
      error: "Authentication required.",
    });
  }

  let claims;
  try {
    claims = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    if (
      typeof claims !== "object" ||
      typeof claims.sub !== "string" ||
      typeof claims.role !== "string"
    ) {
      return response.status(401).json({
        error: "Invalid session.",
      });
    }

  } catch {
    return response.status(401).json({
      error: "Session expired. Please sign in again.",
    });
  }

  try {
    const user = await findActiveUserById(claims.sub);
    if (!user) {
      return response.status(401).json({
        error: "Session is no longer valid.",
      });
    }

    request.user = {
      id: user.id,
      role: user.role,
      fullName: user.fullName,
    };
    return next();
  } catch (error) {
    return next(error);
  }
}
