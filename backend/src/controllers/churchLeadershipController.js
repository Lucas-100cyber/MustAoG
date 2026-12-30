import {
  cellLeadershipPositions,
  churchLeadershipRoles,
  roles,
} from "../constants/roles.js";
import {
  changeCellLeadershipPosition,
  changeLeadershipRole,
  getChurchLeadershipOverview,
} from "../models/churchLeadershipRepository.js";

export async function getChurchLeadership(_request, response) {
  return response.status(200).json({
    data: await getChurchLeadershipOverview(),
  });
}

async function updateLeaderRole(request, response, newRole) {
  const targetUserId = String(request.params.userId || "");
  if (!/^\d+$/.test(targetUserId)) {
    return response.status(400).json({ error: "A valid user ID is required." });
  }

  const result = await changeLeadershipRole(
    targetUserId,
    String(request.user.id),
    newRole,
  );
  if (result.forbidden) {
    return response.status(403).json({ error: "Church administrator access required." });
  }
  if (result.selfAssignment) {
    return response.status(400).json({
      error: "You cannot change your own leadership role.",
    });
  }
  if (result.protectedRole) {
    return response.status(403).json({
      error: "Super administrator accounts cannot be changed here.",
    });
  }
  if (result.notFound) return response.status(404).json({ error: "Active user not found." });
  if (result.notLeader) {
    return response.status(409).json({ error: "This account is not a church leader." });
  }
  return response.status(200).json({
    data: {
      user: result.user,
      changed: result.changed,
    },
  });
}

export async function assignChurchLeadershipRole(request, response) {
  const { role } = request.body ?? {};
  if (!churchLeadershipRoles.includes(role)) {
    return response.status(400).json({ error: "Choose a valid leadership role." });
  }
  return updateLeaderRole(request, response, role);
}

export async function assignChurchCellOffice(request, response) {
  const { cellId, position } = request.params;
  const body = request.body ?? {};
  if (!/^\d+$/.test(String(cellId))) {
    return response.status(400).json({ error: "Choose a valid cell." });
  }
  if (!cellLeadershipPositions.includes(position)) {
    return response.status(400).json({ error: "Choose a valid cell office." });
  }
  if (!Object.hasOwn(body, "userId")) {
    return response.status(400).json({
      error: "Select a cell member or provide null to remove the assignment.",
    });
  }
  const userId =
    body.userId === null || body.userId === ""
      ? null
      : String(body.userId);
  if (userId !== null && !/^\d+$/.test(userId)) {
    return response.status(400).json({ error: "Choose a valid cell member." });
  }

  const result = await changeCellLeadershipPosition({
    cellId: String(cellId),
    userId,
    position,
    adminUserId: String(request.user.id),
  });
  if (result.forbidden) {
    return response.status(403).json({ error: "Church administrator access required." });
  }
  if (result.selfAssignment) {
    return response.status(400).json({
      error: "You cannot change your own cell leadership office.",
    });
  }
  if (result.protectedRole) {
    return response.status(403).json({
      error: "Super administrator accounts cannot be appointed to cell offices here.",
    });
  }
  if (result.cellNotFound) return response.status(404).json({ error: "Cell not found." });
  if (result.invalidMember) {
    return response.status(400).json({
      error: "The selected member must be active and belong to this cell.",
    });
  }
  if (result.duplicateLeader) {
    return response.status(409).json({
      error: "A cell member cannot hold more than one cell office at a time.",
    });
  }
  return response.status(200).json({
    data: {
      user: result.user,
      changed: result.changed,
    },
  });
}

export async function removeChurchLeader(request, response) {
  return updateLeaderRole(request, response, roles.MEMBER);
}
