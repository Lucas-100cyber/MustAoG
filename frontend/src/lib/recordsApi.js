const apiBase = import.meta.env.VITE_API_URL || "/api/v1";

async function request(path, options) {
  const response = await fetch(`${apiBase}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || `Request failed with status ${response.status}.`);
  }

  return result.data;
}

export function getRecords(section) {
  return request(`/records/${encodeURIComponent(section)}`);
}

export function saveRecord(section, payload) {
  return request(`/records/${encodeURIComponent(section)}`, {
    method: "POST",
    body: JSON.stringify({ payload }),
    credentials: "include",
  });
}
