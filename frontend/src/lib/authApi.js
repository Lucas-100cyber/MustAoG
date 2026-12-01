const apiBase = import.meta.env.VITE_API_URL || "/api/v1";

async function authRequest(path, options = {}) {
  const response = await fetch(`${apiBase}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (response.status === 204) return null;

  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.error || "Authentication request failed.");
    error.status = response.status;
    throw error;
  }

  return result.data;
}

export function loginAccount(email, password) {
  return authRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function getCurrentUser() {
  return authRequest("/auth/me");
}

export function logoutAccount() {
  return authRequest("/auth/logout", { method: "POST" });
}

export async function registerAccount(formData) {
  const response = await fetch(`${apiBase}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(formData),
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Could not create your account.");
  }

  return result;
}
