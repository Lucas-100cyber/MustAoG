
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
    const requestError = new Error(
      payload.error || "The request could not be completed.",
    );
    requestError.code = payload.code;
    throw requestError;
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

export async function registerAccount(details) {
  const payload = await request("/auth/register", {
    method: "POST",
    body: JSON.stringify(details),
  });
  const { token, ...userDetails } = payload || {};
  if (token) {
    await saveToken(token, false);
  }
  return userDetails;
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

export function forgotPassword(email) {
  return request("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function resetPassword(token, newPassword) {
  return request("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ token, newPassword }),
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

export function createRecord(section, details, options = {}) {
  return request(`/records/${encodeURIComponent(section)}`, {
    method: "POST",
    body: JSON.stringify({
      payload: details,
      ...(options.scope ? { scope: options.scope } : {}),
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

// -------------------- SUPERADMIN --------------------

export function getAdminUsers(params = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) query.set(key, value);
  }
  const suffix = query.toString();
  return request(`/admin/users${suffix ? `?${suffix}` : ""}`);
}

export function updateAdminUserRole(userId, role) {
  return request(`/admin/users/${encodeURIComponent(userId)}/role`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });
}

export function updateAdminUserStatus(userId, status) {
  return request(`/admin/users/${encodeURIComponent(userId)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export function resetAdminUserPassword(userId, newPassword) {
  return request(`/admin/users/${encodeURIComponent(userId)}/reset-password`, {
    method: "POST",
    body: JSON.stringify({ newPassword }),
  });
}

export function deleteAdminUser(userId) {
  return request(`/admin/users/${encodeURIComponent(userId)}`, {
    method: "DELETE",
  });
}

// -------------------- FEEDBACK --------------------

export function createFeedback(details) {
  return request("/feedback", {
    method: "POST",
    body: JSON.stringify(details),
  });
}

export function getMyFeedback() {
  return request("/feedback/mine");
}

export function getFeedbackList() {
  return request("/feedback");
}

export function updateFeedback(feedbackId, details) {
  return request(`/feedback/${encodeURIComponent(feedbackId)}`, {
    method: "PATCH",
    body: JSON.stringify(details),
  });
}

// -------------------- GAMES & PRAYER --------------------

export function getGameMembers() {
  return request("/games/members");
}

export function getGameCells() {
  return request("/games/cells");
}

export function getGameRooms() {
  return request("/games/rooms");
}

export function createGameRoom(details) {
  return request("/games/rooms", {
    method: "POST",
    body: JSON.stringify(details),
  });
}

export function joinGameRoom(roomId) {
  return request(`/games/rooms/${encodeURIComponent(roomId)}/join`, {
    method: "POST",
  });
}

export function joinGameRoomByCode(inviteCode) {
  return request("/games/rooms/join", {
    method: "POST",
    body: JSON.stringify({ inviteCode }),
  });
}

export function submitGameRoomScore(roomId, score) {
  return request(`/games/rooms/${encodeURIComponent(roomId)}/score`, {
    method: "POST",
    body: JSON.stringify({ score }),
  });
}

export function updateGameRoom(roomId, details) {
  return request(`/games/rooms/${encodeURIComponent(roomId)}`, {
    method: "PATCH",
    body: JSON.stringify(details),
  });
}

export function deleteGameRoom(roomId) {
  return request(`/games/rooms/${encodeURIComponent(roomId)}`, {
    method: "DELETE",
  });
}

export function getAdminGameRooms() {
  return request("/games/admin/rooms");
}

export function createAdminGameRoom(details) {
  return request("/games/admin/rooms", {
    method: "POST",
    body: JSON.stringify(details),
  });
}

export function getPrayerPartner(cellOnly = false) {
  return request(`/prayer/partner${cellOnly ? "?cellOnly=1" : ""}`);
}

export function getLiveServices() {
  return request("/live-services");
}

export function getLiveServiceAudits(limit = 100) {
  return request(`/live-services/audit?limit=${encodeURIComponent(limit)}`);
}

export function createLiveService(details) {
  return request("/live-services", {
    method: "POST",
    body: JSON.stringify(details),
  });
}

export function delegateLiveService(liveServiceId, facilitatorId) {
  return request(`/live-services/${encodeURIComponent(liveServiceId)}/facilitator`, {
    method: "PATCH",
    body: JSON.stringify({ facilitatorId }),
  });
}

export function updateLiveServiceSchedule(liveServiceId, details) {
  return request(`/live-services/${encodeURIComponent(liveServiceId)}/schedule`, {
    method: "PATCH",
    body: JSON.stringify(details),
  });
}

export function openLiveService(liveServiceId, confirmEarly = false) {
  return request(`/live-services/${encodeURIComponent(liveServiceId)}/open`, {
    method: "POST",
    body: JSON.stringify({ confirmEarly }),
  });
}

export function endLiveService(liveServiceId) {
  return request(`/live-services/${encodeURIComponent(liveServiceId)}/end`, {
    method: "POST",
  });
}

export function getLiveServiceAccess(liveServiceId) {
  return request(`/live-services/${encodeURIComponent(liveServiceId)}/token`, {
    method: "POST",
  });
}

export function getLiveServiceInteractions(liveServiceId) {
  return request(`/live-services/${encodeURIComponent(liveServiceId)}/interactions`);
}

export function sendLiveServiceComment(liveServiceId, message) {
  return request(`/live-services/${encodeURIComponent(liveServiceId)}/comments`, {
    method: "POST",
    body: JSON.stringify({ message }),
  });
}

export function setLiveServiceHand(liveServiceId, raised) {
  return request(`/live-services/${encodeURIComponent(liveServiceId)}/hands`, {
    method: "PUT",
    body: JSON.stringify({ raised }),
  });
}

export function leaveLiveService(liveServiceId) {
  return request(`/live-services/${encodeURIComponent(liveServiceId)}/leave`, {
    method: "POST",
  });
}

export function allowLiveServiceScreenShare(liveServiceId, participantId) {
  return request(`/live-services/${encodeURIComponent(liveServiceId)}/share-screen`, {
    method: "POST",
    body: JSON.stringify({ participantId }),
  });
}

export function updateLiveServiceBreak(liveServiceId, details) {
  return request(`/live-services/${encodeURIComponent(liveServiceId)}/break`, {
    method: "POST",
    body: JSON.stringify(details),
  });
}

export function disableLiveService(liveServiceId) {
  return request(`/live-services/${encodeURIComponent(liveServiceId)}/disable`, {
    method: "POST",
  });
}

export function enableLiveService(liveServiceId) {
  return request(`/live-services/${encodeURIComponent(liveServiceId)}/enable`, {
    method: "POST",
  });
}

export function deleteLiveService(liveServiceId) {
  return request(`/live-services/${encodeURIComponent(liveServiceId)}`, {
    method: "DELETE",
  });
}

export function getAdminAuditLogs(limit = 100) {
  return request(`/admin/audit-logs?limit=${encodeURIComponent(limit)}`);
}

// -------------------- DEPARTMENTS --------------------

export function getDepartmentList() {
  return request("/departments");
}

export function getDepartmentDetail(departmentId) {
  return request(`/departments/${encodeURIComponent(departmentId)}`);
}

export function createDepartment(details) {
  return request("/departments", {
    method: "POST",
    body: JSON.stringify(details),
  });
}

export function updateDepartment(departmentId, details) {
  return request(`/departments/${encodeURIComponent(departmentId)}`, {
    method: "PATCH",
    body: JSON.stringify(details),
  });
}

export function deleteDepartment(departmentId) {
  return request(`/departments/${encodeURIComponent(departmentId)}`, {
    method: "DELETE",
  });
}

export function updateDepartmentLeaders(departmentId, userIds) {
  return request(`/departments/${encodeURIComponent(departmentId)}/leaders`, {
    method: "PUT",
    body: JSON.stringify({ userIds }),
  });
}

export function updateDepartmentOffice(departmentId, position, userId) {
  return request(
    `/departments/${encodeURIComponent(departmentId)}/offices/${encodeURIComponent(position)}`,
    {
      method: "PUT",
      body: JSON.stringify({ userId }),
    },
  );
}

export function createDepartmentAnnouncement(departmentId, details) {
  return request(
    `/departments/${encodeURIComponent(departmentId)}/announcements`,
    {
      method: "POST",
      body: JSON.stringify(details),
    },
  );
}

export function deleteDepartmentAnnouncement(departmentId, announcementId) {
  return request(
    `/departments/${encodeURIComponent(departmentId)}/announcements/${encodeURIComponent(announcementId)}`,
    { method: "DELETE" },
  );
}

// -------------------- PERSONAL SYNC --------------------

export function getPersonalData(kind) {
  return request(`/personal/${encodeURIComponent(kind)}`);
}

export function savePersonalData(kind, data) {
  return request(`/personal/${encodeURIComponent(kind)}`, {
    method: "PUT",
    body: JSON.stringify({ data }),
  });
}

// -------------------- CHAT MODERATION --------------------

export function markCommunityChatRead(group, lastReadId) {
  return request(
    `/community-chat/groups/${encodeURIComponent(group.scopeType)}/${encodeURIComponent(group.scopeValue)}/read`,
    {
      method: "POST",
      body: JSON.stringify({ lastReadId: String(lastReadId) }),
    },
  );
}

export function deleteCommunityChatMessage(group, messageId) {
  return request(
    `/community-chat/groups/${encodeURIComponent(group.scopeType)}/${encodeURIComponent(group.scopeValue)}/messages/${encodeURIComponent(messageId)}`,
    { method: "DELETE" },
  );
}

export function reportCommunityChatMessage(messageId, reason) {
  return request(`/community-chat/messages/${encodeURIComponent(messageId)}/report`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export function getCommunityChatReports() {
  return request("/community-chat/reports");
}

export function resolveCommunityChatReport(reportId) {
  return request(`/community-chat/reports/${encodeURIComponent(reportId)}/resolve`, {
    method: "PATCH",
  });
}

// -------------------- CELL MANAGEMENT --------------------

export function createCell(name) {
  return request("/cells/admin/cells", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

export function renameCell(cellId, name) {
  return request(`/cells/admin/cells/${encodeURIComponent(cellId)}`, {
    method: "PATCH",
    body: JSON.stringify({ name }),
  });
}

export function deleteCell(cellId) {
  return request(`/cells/admin/cells/${encodeURIComponent(cellId)}`, {
    method: "DELETE",
  });
}

export function addCellMember(cellId, userId) {
  return request(`/cells/admin/cells/${encodeURIComponent(cellId)}/members`, {
    method: "POST",
    body: JSON.stringify({ userId }),
  });
}

export function removeCellMember(cellId, userId) {
  return request(
    `/cells/admin/cells/${encodeURIComponent(cellId)}/members/${encodeURIComponent(userId)}`,
    { method: "DELETE" },
  );
}

export function getCellAssignmentCandidates() {
  return request("/cells/admin/members");
}

export function getCellAdminContributions(cellId) {
  return request(
    `/cells/admin/cells/${encodeURIComponent(cellId)}/contributions`,
  );
}

export function adminDeleteCellPost(cellId, postId) {
  return request(
    `/cells/admin/cells/${encodeURIComponent(cellId)}/posts/${encodeURIComponent(postId)}`,
    { method: "DELETE" },
  );
}

export function updateCellPost(postId, details) {
  return request(`/cells/mine/posts/${encodeURIComponent(postId)}`, {
    method: "PATCH",
    body: JSON.stringify(details),
  });
}

export function deleteCellPost(postId) {
  return request(`/cells/mine/posts/${encodeURIComponent(postId)}`, {
    method: "DELETE",
  });
}

export function deleteCellComment(postId, commentId) {
  return request(
    `/cells/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`,
    { method: "DELETE" },
  );
}

export function updateCellEvent(eventId, details) {
  return request(`/cells/mine/events/${encodeURIComponent(eventId)}`, {
    method: "PATCH",
    body: JSON.stringify(details),
  });
}

export function deleteCellEvent(eventId) {
  return request(`/cells/mine/events/${encodeURIComponent(eventId)}`, {
    method: "DELETE",
  });
}


// -------------------- EXPORTS --------------------

export async function downloadExport(path, fallbackFilename) {
  const token = await getStoredToken();
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || "The export could not be downloaded.");
  }
  const blob = await response.blob();
  const disposition = response.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const filename = match?.[1] || fallbackFilename;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return filename;
}
