import { cellLeadershipPositions, roles } from "../constants/roles.js";
import { findActiveUserById } from "../models/userRepository.js";
import {
  createCellBroadcast,
  createCellContribution,
  createCellEvent,
  createCellPost,
  createCellPostComment,
  ensureCellForUser,
  findCellPost,
  getCellPosition,
  listCellBroadcasts,
  listCellContributions,
  listCellEvents,
  listCellMembers,
  listCellMemberIds,
  listCellPosts,
  listCellPostComments,
  listCellsForAdmin,
  replaceCellLeaders,
} from "../models/cellRepository.js";
import { sendPushJob } from "../services/pushDelivery.js";

const leadership = new Set(cellLeadershipPositions);
const activityLeaders = new Set(["chair", "secretary"]);

function cleanText(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

async function getMembership(request) {
  const user = await findActiveUserById(request.user.id);
  if (!user) return null;
  const cell = await ensureCellForUser(user.id);
  if (!cell) return null;
  return {
    user,
    cell,
    position: await getCellPosition(cell.id, user.id),
  };
}

function rejectCellAdmin(request, response) {
  if (request.user.role !== roles.CELL_ADMIN) return false;
  response.status(403).json({
    error: "Cell admins use the all-cells administration workspace.",
  });
  return true;
}

export async function getMyCell(request, response) {
  if (request.user.role === roles.CELL_ADMIN) {
    return response.status(403).json({
      error: "Cell admins use the all-cells administration workspace.",
    });
  }
  const membership = await getMembership(request);
  if (!membership) {
    return response.status(404).json({ error: "Your account is not assigned to a cell." });
  }
  const [members, posts, events, broadcasts, contributions] = await Promise.all([
    listCellMembers(membership.cell.id),
    listCellPosts(membership.cell.id),
    listCellEvents(membership.cell.id),
    listCellBroadcasts(membership.cell.id),
    listCellContributions(
      membership.cell.id,
      membership.user.id,
      membership.position === "treasurer",
    ),
  ]);
  return response.status(200).json({
    data: {
      cell: membership.cell,
      position: membership.position,
      members,
      posts,
      events,
      broadcasts,
      contributions,
      contributionView: membership.position === "treasurer" ? "cell" : "mine",
    },
  });
}

export async function createCellPostController(request, response) {
  if (rejectCellAdmin(request, response)) return;
  const membership = await getMembership(request);
  if (!membership) {
    return response.status(404).json({ error: "Your account is not assigned to a cell." });
  }
  const { type } = request.body ?? {};
  const title = cleanText(request.body?.title, 150);
  const body = cleanText(request.body?.body, 5000);
  if (!["story", "announcement"].includes(type) || !title || !body) {
    return response.status(400).json({
      error: "Choose a post type and provide a title and story.",
    });
  }
  if (type === "announcement" && !activityLeaders.has(membership.position)) {
    return response.status(403).json({
      error: "Only the chair or secretary can publish cell announcements.",
    });
  }
  const post = await createCellPost({
    cellId: membership.cell.id,
    authorId: membership.user.id,
    type,
    title,
    body,
  });
  return response.status(201).json({ data: post });
}

export async function getCellPostComments(request, response) {
  if (rejectCellAdmin(request, response)) return;
  const membership = await getMembership(request);
  if (!membership) {
    return response.status(404).json({ error: "Your account is not assigned to a cell." });
  }
  const postExists = await findCellPost(
    membership.cell.id,
    request.params.postId,
  );
  if (!postExists) return response.status(404).json({ error: "Cell story not found." });
  const comments = await listCellPostComments(request.params.postId);
  return response.status(200).json({ data: comments });
}

export async function createCellPostCommentController(request, response) {
  if (rejectCellAdmin(request, response)) return;
  const membership = await getMembership(request);
  if (!membership) {
    return response.status(404).json({ error: "Your account is not assigned to a cell." });
  }
  const body = cleanText(request.body?.body, 1000);
  if (!body) return response.status(400).json({ error: "Comment cannot be empty." });
  const postExists = await findCellPost(
    membership.cell.id,
    request.params.postId,
  );
  if (!postExists) return response.status(404).json({ error: "Cell story not found." });
  const comment = await createCellPostComment(
    request.params.postId,
    membership.user.id,
    body,
  );
  return response.status(201).json({ data: comment });
}

export async function createCellEventController(request, response) {
  if (rejectCellAdmin(request, response)) return;
  const membership = await getMembership(request);
  if (!membership) {
    return response.status(404).json({ error: "Your account is not assigned to a cell." });
  }
  if (!activityLeaders.has(membership.position)) {
    return response.status(403).json({
      error: "Only the chair or secretary can schedule cell events.",
    });
  }
  const title = cleanText(request.body?.title, 150);
  const details = cleanText(request.body?.details, 2000);
  const location = cleanText(request.body?.location, 200);
  const semester = cleanText(request.body?.semester, 80);
  const startsAt = cleanText(request.body?.startsAt, 32);
  const date = new Date(startsAt);
  if (
    !title ||
    !semester ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(startsAt) ||
    Number.isNaN(date.getTime())
  ) {
    return response.status(400).json({
      error: "Event title, semester, and a valid date are required.",
    });
  }
  const event = await createCellEvent({
    cellId: membership.cell.id,
    createdBy: membership.user.id,
    title,
    details,
    location,
    semester,
    startsAt: `${startsAt.replace("T", " ")}:00`,
  });
  return response.status(201).json({ data: event });
}

export async function createCellContributionController(request, response) {
  if (rejectCellAdmin(request, response)) return;
  const membership = await getMembership(request);
  if (!membership) {
    return response.status(404).json({ error: "Your account is not assigned to a cell." });
  }
  const amount = Number(request.body?.amount);
  const note = cleanText(request.body?.note, 300);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100000000) {
    return response.status(400).json({ error: "Enter a valid contribution amount." });
  }
  const contribution = await createCellContribution({
    cellId: membership.cell.id,
    userId: membership.user.id,
    amount: amount.toFixed(2),
    note,
  });
  return response.status(201).json({
    data: {
      ...contribution,
      notice: "Contribution recorded only; no payment was processed.",
    },
  });
}

export async function getCellAdminOverview(request, response) {
  if (request.user.role !== roles.CELL_ADMIN) {
    return response.status(403).json({ error: "Cell admin access required." });
  }
  return response.status(200).json({ data: await listCellsForAdmin() });
}

export async function assignCellLeadersController(request, response) {
  if (request.user.role !== roles.CELL_ADMIN) {
    return response.status(403).json({ error: "Cell admin access required." });
  }
  const leaders = request.body?.leaders;
  if (!leaders || typeof leaders !== "object" || Array.isArray(leaders)) {
    return response.status(400).json({ error: "Leader assignments are required." });
  }
  const leaderIds = {};
  for (const position of leadership) {
    const value = leaders[position];
    if (value !== undefined && value !== null && value !== "") {
      if (!/^\d+$/.test(String(value))) {
        return response.status(400).json({ error: `Invalid ${position} selection.` });
      }
      leaderIds[position] = String(value);
    } else {
      leaderIds[position] = null;
    }
  }
  const result = await replaceCellLeaders(request.params.cellId, leaderIds);
  if (result.duplicateLeader) {
    return response.status(400).json({
      error: "Each cell leadership position must be assigned to a different member.",
    });
  }
  if (result.invalidMember) {
    return response.status(400).json({
      error: "Each selected leader must be an active member of this cell.",
    });
  }
  if (!result.found) return response.status(404).json({ error: "Cell not found." });
  return response.status(200).json({ data: { updated: true } });
}

export async function broadcastToCellController(request, response) {
  if (request.user.role !== roles.CELL_ADMIN) {
    return response.status(403).json({ error: "Cell admin access required." });
  }
  const cellId = String(request.params.cellId);
  if (!/^\d+$/.test(cellId)) {
    return response.status(400).json({ error: "Invalid cell selection." });
  }
  const title = cleanText(request.body?.title, 120);
  const body = cleanText(request.body?.body, 500);
  if (!title || !body) {
    return response.status(400).json({ error: "Notification title and message are required." });
  }
  const cellMembers = await listCellMemberIds(cellId);
  if (cellMembers.length === 0) {
    return response.status(404).json({ error: "Cell not found or has no active members." });
  }
  const broadcast = await createCellBroadcast(
    cellId,
    String(request.user.id),
    title,
    body,
  );
  const deliveryResults = await Promise.allSettled(
    cellMembers.map((recipientUserId) =>
      sendPushJob({
        recipientUserId,
        title,
        body,
        targetUrl: "/cell",
      }),
    ),
  );
  const delivery = deliveryResults.reduce(
    (result, item) => {
      if (item.status === "rejected") result.failed += 1;
      else if (item.value.pending) result.pending += 1;
      else result.sent += item.value.sent;
      return result;
    },
    { sent: 0, pending: 0, failed: 0 },
  );
  return response.status(201).json({ data: { broadcast, ...delivery } });
}
