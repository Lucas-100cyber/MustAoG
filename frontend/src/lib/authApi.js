const API_BASE = "/api/v1";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || "The request could not be completed.");
  }
  return payload.data ?? payload;
}

export function loginAccount(email, password) {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function registerAccount(details) {
  return request("/auth/register", {
    method: "POST",
    body: JSON.stringify(details),
  });
}

export function getCurrentUser() {
  return request("/auth/me");
}

export function logoutAccount() {
  return request("/auth/logout", { method: "POST" });
}

export function updateCurrentUser(details) {
  return request("/auth/me", {
    method: "PATCH",
    body: JSON.stringify(details),
  });
}

export function getRecords(section) {
  return request(`/records/${section}`);
}

export function createRecord(section, payload) {
  return request(`/records/${section}`, {
    method: "POST",
    body: JSON.stringify({ payload }),
  });
}

export function updateRecord(section, id, payload) {
  return request(`/records/${section}/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ payload }),
  });
}

export function deleteRecord(section, id) {
  return request(`/records/${section}/${id}`, {
    method: "DELETE",
  });
}

export function getCommunityOverview() {
  return request("/community/overview");
}
