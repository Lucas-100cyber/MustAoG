import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export function authenticate(request, response, next) {
  const token = request.cookies?.[env.sessionCookieName];

  if (!token) {
    return response.status(401).json({ error: "Authentication required." });
  }

  try {
    const claims = jwt.verify(token, env.jwtSecret, {
      algorithms: ["HS256"],
    });

    if (
      typeof claims !== "object" ||
      typeof claims.sub !== "string" ||
      typeof claims.role !== "string"
    ) {
      return response.status(401).json({ error: "Invalid session." });
    }

    request.user = { id: claims.sub, role: claims.role };
    return next();
  } catch {
    return response.status(401).json({ error: "Session expired. Please sign in again." });
  }
}
