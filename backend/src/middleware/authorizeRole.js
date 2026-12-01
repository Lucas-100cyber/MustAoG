export function authorizeRole(...allowedRoles) {
  return function roleAuthorization(request, response, next) {
    if (!request.user) {
      return response.status(401).json({ error: "Authentication required." });
    }

    const userRoles = Array.isArray(request.user.roles)
      ? request.user.roles
      : [request.user.role].filter(Boolean);

    if (!allowedRoles.some((role) => userRoles.includes(role))) {
      return response.status(403).json({ error: "Insufficient permissions." });
    }

    return next();
  };
}
