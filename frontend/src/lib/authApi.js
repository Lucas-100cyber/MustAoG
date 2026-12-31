
import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";

const API_BASE = import.meta.env.VITE_API_URL || "/api/v1";

const isAndroid = Capacitor.getPlatform() === "android";
const isNative = Capacitor.isNativePlatform();
const TOKEN_KEY = "maog_auth_token";
let inMemoryToken = null;

// -------------------- TOKEN MANAGEMENT --------------------

async function getStoredToken() {
  if (inMemoryToken) return inMemoryToken;

  let value = null;

  if (isNative) {
    try {
      ({ value } = await Preferences.get({
        key: TOKEN_KEY,
      }));
    } catch {
      value = window.localStorage.getItem(TOKEN_KEY);
    }

    if (!value) {
      value = window.localStorage.getItem(TOKEN_KEY);
    }
  } else {
    try {
      value =
        window.sessionStorage.getItem(TOKEN_KEY) ||
        window.localStorage.getItem(TOKEN_KEY);
    } catch {
      value = window.localStorage.getItem(TOKEN_KEY);
    }
  }

  inMemoryToken = value;
  return inMemoryToken;
}

async function saveToken(token, rememberMe) {
  if (!token) return;

  inMemoryToken = token;

  if (isNative) {
    if (rememberMe) {
      try {
        await Preferences.set({
          key: TOKEN_KEY,
          value: token,
        });
      } catch {}

      window.localStorage.setItem(TOKEN_KEY, token);
    } else {
      await removeToken();
    }
    return;
  }

  try {
    window.sessionStorage.removeItem(TOKEN_KEY);
  } catch {}
  window.localStorage.removeItem(TOKEN_KEY);

  if (rememberMe) {
    window.localStorage.setItem(TOKEN_KEY, token);
  } else {
    try {
      window.sessionStorage.setItem(TOKEN_KEY, token);
    } catch {}
  }
}

async function removeToken() {
  inMemoryToken = null;

  if (isNative) {
    try {
      await Preferences.remove({
        key: TOKEN_KEY,
      });
    } catch {}
  }

  window.localStorage.removeItem(TOKEN_KEY);
  try {
    window.sessionStorage.removeItem(TOKEN_KEY);
  } catch {}
}

// -------------------- API REQUEST HANDLER --------------------

async function request(path, options = {}) {
  const token = await getStoredToken();

  const headers = {
    "Content-Type": "application/json",
    ...(isNative
      ? { "X-App-Platform": isAndroid ? "android" : "ios" }
      : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: "include",
    headers,
  });

  if (response.status === 204) {
    return null;
  }

  const payload = await response.json().catch(() => ({}));

  if (response.status === 401) {
    await removeToken();

    throw new Error(
      payload.error || "Session expired. Please sign in again.",
    );
  }

  if ([502, 503, 504].includes(response.status)) {
    throw new Error(
      "The server is temporarily unavailable. Please ensure the API and website tunnel are running, then try again.",
    );
  }

  if (!response.ok) {
    throw new Error(
      payload.error || "The request could not be completed.",
    );
  }

  return payload.data ?? payload;
}

// -------------------- AUTHENTICATION --------------------

export async function loginAccount(email, password, rememberMe = false) {
  const user = await request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password, rememberMe }),
  });

  const { token, ...userDetails } = user;

  if (isNative && !token) {
    throw new Error("Authentication token was not received.");
  }

  if (token) {
    await saveToken(token, rememberMe);
  }

  return userDetails;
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

export async function logoutAccount() {
  try {
    await request("/auth/logout", {
      method: "POST",
    });
  } finally {
    await removeToken();
  }
}

export function updateCurrentUser(details) {
  return request("/auth/me", {
    method: "PATCH",
    body: JSON.stringify(details),
  });
}

export function changePassword(details) {
  return request("/auth/password", {
    method: "PATCH",
    body: JSON.stringify(details),
  });
}

export async function deleteCurrentAccount(details) {
  await request("/auth/me", {
    method: "DELETE",
    body: JSON.stringify(details),
  });
  await removeToken();
}

// -------------------- RECORDS --------------------

export function getRecords(section) {
  if (!section) {
    throw new Error("A record section is required.");
  }

  return request(`/records/${encodeURIComponent(section)}`);
}

export function getArchivedRecords(section) {
  if (!section) {
    throw new Error("An archive section is required.");
  }
  return request(`/records/${encodeURIComponent(section)}/archive`);
}

export function getServiceSemesterLogs(semester = "") {
  const params = new URLSearchParams();
  if (semester) params.set("semester", semester);
  const query = params.toString();
  return request(`/records/services/semester-logs${query ? `?${query}` : ""}`);
}

export function createRecord(section, details) {
  return request(`/records/${encodeURIComponent(section)}`, {
    method: "POST",
    body: JSON.stringify({
      payload: details,
    }),
  });
}

export function updateRecord(section, id, details) {
  return request(
    `/records/${encodeURIComponent(section)}/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify({
        payload: details,
      }),
    },
  );
}

export function deleteRecord(section, id) {
  return request(
    `/records/${encodeURIComponent(section)}/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
    },
  );
}

// -------------------- USERS --------------------

export function getUsers(search = "") {
  const params = new URLSearchParams();

  if (search) {
    params.set("search", search);
  }

  const query = params.toString();

  return request(`/auth/users${query ? `?${query}` : ""}`);
}

export function getTodaysBirthdays() {
  return request("/auth/birthdays/today");
}

// -------------------- BIRTHDAYS --------------------

export function getActiveBirthdays() {
  return request("/birthdays/active");
}

export function getBirthdayRecordEngagement(recordIds) {
  const params = new URLSearchParams({ recordIds: recordIds.join(",") });
  return request(`/birthdays/records/engagement?${params}`);
}

export function setBirthdayRecordLike(recordId, liked) {
  return request(
    `/birthdays/records/${encodeURIComponent(recordId)}/like`,
    { method: liked ? "PUT" : "DELETE" },
  );
}

export function getBirthdayRecordComments(recordId) {
  return request(`/birthdays/records/${encodeURIComponent(recordId)}/comments`);
}

export function createBirthdayRecordComment(recordId, body) {
  return request(`/birthdays/records/${encodeURIComponent(recordId)}/comments`, {
    method: "POST",
    body: JSON.stringify({ body }),
  });
}

export function setBirthdayPostLike(postId, liked) {
  return request(
    `/birthdays/${encodeURIComponent(postId)}/like`,
    { method: liked ? "PUT" : "DELETE" },
  );
}

export function getBirthdayPostComments(postId) {
  return request(`/birthdays/${encodeURIComponent(postId)}/comments`);
}

export function createBirthdayPostComment(postId, body) {
  return request(`/birthdays/${encodeURIComponent(postId)}/comments`, {
    method: "POST",
    body: JSON.stringify({ body }),
  });
}

export function updateBirthdayPost(postId, details) {
  return request(`/birthdays/${encodeURIComponent(postId)}`, {
    method: "PATCH",
    body: JSON.stringify(details),
  });
}

export function deleteBirthdayPost(postId) {
  return request(`/birthdays/${encodeURIComponent(postId)}`, {
    method: "DELETE",
  });
}

// -------------------- PUSH NOTIFICATIONS --------------------

export function getPushConfiguration() {
  return request("/push/config");
}

export function getMyPushSubscriptions() {
  return request("/push/subscriptions/mine");
}

export function savePushSubscription(platform, subscription) {
  return request("/push/subscriptions", {
    method: "POST",
    body: JSON.stringify({ platform, subscription }),
  });
}

export function deletePushSubscription(platform, subscription) {
  return request("/push/subscriptions", {
    method: "DELETE",
    body: JSON.stringify({ platform, subscription }),
  });
}

// -------------------- ACTIVITY REGISTRATIONS --------------------

export function registerForActivity(details) {
  return request("/activity-registrations", {
    method: "POST",
    body: JSON.stringify(details),
  });
}

export function cancelActivityRegistration(serviceId) {
  return request(
    `/activity-registrations/${encodeURIComponent(serviceId)}`,
    {
      method: "DELETE",
    },
  );
}

export function getMyActivityRegistrations(serviceId = "") {
  const params = new URLSearchParams();

  if (serviceId) {
    params.set("serviceId", serviceId);
  }

  const query = params.toString();

  return request(
    `/activity-registrations/mine${query ? `?${query}` : ""}`,
  );
}

export function getConvenerActivityRegistrations() {
  return request("/activity-registrations/convener");
}

// -------------------- SERVICE ENGAGEMENT --------------------

export function getServiceEngagementSummaries(serviceIds) {
  const params = new URLSearchParams({
    serviceIds: serviceIds.join(","),
  });
  return request(`/service-engagement?${params.toString()}`);
}

export function setServiceLike(serviceId, liked) {
  return request(
    `/service-engagement/${encodeURIComponent(serviceId)}/like`,
    { method: liked ? "PUT" : "DELETE" },
  );
}

export function getServiceComments(serviceId) {
  return request(
    `/service-engagement/${encodeURIComponent(serviceId)}/comments`,
  );
}

export function createServiceComment(serviceId, body) {
  return request(
    `/service-engagement/${encodeURIComponent(serviceId)}/comments`,
    {
      method: "POST",
      body: JSON.stringify({ body }),
    },
  );
}

// -------------------- MEMBER ACTIVITY --------------------

export function getMyActivityStats() {
  return request("/member-activity/stats");
}

export function recordMyAppActivity() {
  return request("/member-activity/heartbeat", { method: "POST" });
}

export function awardLearningXp(xp, streak, game = "general") {
  return request("/member-activity/learning", {
    method: "POST",
    body: JSON.stringify({ xp, streak, game }),
  });
}

export function getLearningGameStats(game = "") {
  const params = new URLSearchParams();
  if (game) params.set("game", game);
  const query = params.toString();
  return request(`/member-activity/learning${query ? `?${query}` : ""}`);
}

export function getMyServiceAttendance(serviceIds) {
  if (serviceIds.length === 0) return Promise.resolve([]);
  const params = new URLSearchParams({ serviceIds: serviceIds.join(",") });
  return request(`/member-activity/attendance?${params.toString()}`);
}

export function checkInToService(serviceId) {
  return request(
    `/member-activity/attendance/${encodeURIComponent(serviceId)}`,
    { method: "POST" },
  );
}

// -------------------- COMMUNITY --------------------

export function getCommunityOverview() {
  return request("/community/overview");
}

export function getAcademicSemesters() {
  return request("/community/semesters");
}

export function createAcademicSemester(details) {
  return request("/community/semesters", {
    method: "POST",
    body: JSON.stringify(details),
  });
}

export function getCommunityChatGroups() {
  return request("/community-chat/groups");
}

export function getCommunityChatMessages(group, after = "0") {
  const cursor = new URLSearchParams({ after });
  return request(
    `/community-chat/groups/${encodeURIComponent(group.scopeType)}/${encodeURIComponent(group.scopeValue)}/messages?${cursor}`,
  );
}

export function sendCommunityChatMessage(group, body) {
  return request(
    `/community-chat/groups/${encodeURIComponent(group.scopeType)}/${encodeURIComponent(group.scopeValue)}/messages`,
    {
      method: "POST",
      body: JSON.stringify({ body }),
    },
  );
}

// -------------------- CELL COMMUNITY --------------------

export function getMyCell() {
  return request("/cells/mine");
}

export function createCellPost(details) {
  return request("/cells/mine/posts", {
    method: "POST",
    body: JSON.stringify(details),
  });
}

export function getCellPostComments(postId) {
  return request(`/cells/posts/${encodeURIComponent(postId)}/comments`);
}

export function createCellPostComment(postId, body) {
  return request(`/cells/posts/${encodeURIComponent(postId)}/comments`, {
    method: "POST",
    body: JSON.stringify({ body }),
  });
}

export function createCellEvent(details) {
  return request("/cells/mine/events", {
    method: "POST",
    body: JSON.stringify(details),
  });
}

export function createCellContribution(details) {
  return request("/cells/mine/contributions", {
    method: "POST",
    body: JSON.stringify(details),
  });
}

export function getCellAdminOverview() {
  return request("/cells/admin");
}

export function assignCellLeaders(cellId, leaders) {
  return request(`/cells/admin/cells/${encodeURIComponent(cellId)}/leaders`, {
    method: "PUT",
    body: JSON.stringify({ leaders }),
  });
}

export function sendCellNotification(cellId, details) {
  return request(
    `/cells/admin/cells/${encodeURIComponent(cellId)}/notifications`,
    {
      method: "POST",
      body: JSON.stringify(details),
    },
  );
}

// -------------------- CHURCH LEADERSHIP --------------------

export function getChurchLeadership() {
  return request("/church-leadership");
}

export function assignChurchLeadershipRole(userId, role) {
  return request(`/church-leadership/${encodeURIComponent(userId)}`, {
    method: "PUT",
    body: JSON.stringify({ role }),
  });
}

export function assignChurchCellOffice(cellId, position, userId) {
  return request(
    `/church-leadership/cell-offices/${encodeURIComponent(cellId)}/${encodeURIComponent(position)}`,
    {
      method: "PUT",
      body: JSON.stringify({ userId }),
    },
  );
}

export function removeChurchLeader(userId) {
  return request(`/church-leadership/${encodeURIComponent(userId)}`, {
    method: "DELETE",
  });
}
 