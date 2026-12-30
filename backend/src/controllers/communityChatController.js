import {
  canAccessCommunityChatGroup,
  createCommunityChatMessage,
  listCommunityChatGroups,
  listCommunityChatMessages,
} from "../models/communityChatRepository.js";

const allowedScopes = new Set(["fellowship", "cell", "department"]);

function getScope(request) {
  const scopeType = request.params.scopeType;
  const scopeValue = request.params.scopeValue?.trim();
  if (
    !allowedScopes.has(scopeType) ||
    !scopeValue ||
    scopeValue.length > 150 ||
    (scopeType === "fellowship" && scopeValue !== "mustag")
  ) {
    return null;
  }
  return { scopeType, scopeValue };
}

export async function getCommunityChatGroups(request, response) {
  return response.status(200).json({
    data: await listCommunityChatGroups(request.user.id),
  });
}

export async function getCommunityChatMessages(request, response) {
  const scope = getScope(request);
  if (!scope) {
    return response.status(400).json({ error: "Choose a valid chat group." });
  }
  if (
    request.query.after !== undefined &&
    !/^\d+$/.test(String(request.query.after))
  ) {
    return response.status(400).json({ error: "Invalid message cursor." });
  }
  const allowed = await canAccessCommunityChatGroup(
    request.user.id,
    scope.scopeType,
    scope.scopeValue,
  );
  if (!allowed) {
    return response.status(403).json({ error: "You are not a member of this chat group." });
  }
  const afterId = String(request.query.after || "0");
  const messages = await listCommunityChatMessages(
    scope.scopeType,
    scope.scopeValue,
    afterId,
  );
  return response.status(200).json({ data: messages });
}

export async function postCommunityChatMessage(request, response) {
  const scope = getScope(request);
  if (!scope) {
    return response.status(400).json({ error: "Choose a valid chat group." });
  }
  const body =
    typeof request.body?.body === "string" ? request.body.body.trim() : "";
  if (!body || body.length > 2000) {
    return response.status(400).json({
      error: "Messages must contain 1 to 2,000 characters.",
    });
  }
  const allowed = await canAccessCommunityChatGroup(
    request.user.id,
    scope.scopeType,
    scope.scopeValue,
  );
  if (!allowed) {
    return response.status(403).json({ error: "You are not a member of this chat group." });
  }
  const message = await createCommunityChatMessage(
    scope.scopeType,
    scope.scopeValue,
    request.user.id,
    body,
  );
  return response.status(201).json({ data: message });
}
