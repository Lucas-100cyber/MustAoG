export function normalizeDepartments(values) {
  if (!Array.isArray(values)) return [];
  const seen = new Set();
  const departments = [];
  for (const value of values) {
    const name = typeof value === "string" ? value.trim() : "";
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    departments.push(name);
  }
  return departments;
}

export function getDepartments(user) {
  const departments = Array.isArray(user?.departments) ? user.departments : [];
  const legacyDepartment =
    typeof user?.department === "string" && user.department.trim()
      ? [user.department]
      : [];
  return normalizeDepartments([...departments, ...legacyDepartment]);
}

export function formatDepartments(user, fallback = "") {
  const departments = getDepartments(user);
  return departments.length > 0 ? departments.join(", ") : fallback;
}
