import { findActiveUserById } from "../models/userRepository.js";
import {
  createBirthdayPostComment,
  deleteBirthdayPost,
  findBirthdayPost,
  listActiveBirthdayPosts,
  listBirthdayPostComments,
  setBirthdayPostLike,
  updateBirthdayPost,
} from "../models/birthdayRepository.js";
import { dateKey, getDateParts } from "../services/birthdayDate.js";
import { roles } from "../constants/roles.js";

function validPostId(value) {
  return typeof value === "string" && /^\d{1,20}$/.test(value);
}

const birthdayPostManagers = new Set([
  roles.CELL_ADMIN,
  roles.CHURCH_ADMIN,
  roles.DEPARTMENT_DIRECTOR,
  roles.SUPERADMIN,
  roles.PROGRAM_COORDINATOR,
  roles.SECRETARY,
]);

async function findPost(postId, response) {
  if (!validPostId(postId)) {
    response.status(400).json({ error: "A valid birthday post ID is required." });
    return null;
  }
  const post = await findBirthdayPost(postId);
  if (!post) {
    response.status(404).json({ error: "Birthday post not found." });
    return null;
  }
  return post;
}

export async function getActiveBirthdays(request, response) {
  const birthdays = await listActiveBirthdayPosts(
    dateKey(getDateParts()),
    String(request.user.id),
  );
  return response.status(200).json({ data: birthdays });
}

export async function likeBirthdayPost(request, response) {
  const post = await findPost(request.params.postId, response);
  if (!post) return;
  const user = await findActiveUserById(String(request.user.id));
  if (!user) return response.status(404).json({ error: "Member account not found." });
  const summary = await setBirthdayPostLike(
    post.id,
    String(request.user.id),
    true,
  );
  return response.status(200).json({ data: summary });
}

export async function unlikeBirthdayPost(request, response) {
  const post = await findPost(request.params.postId, response);
  if (!post) return;
  const user = await findActiveUserById(String(request.user.id));
  if (!user) return response.status(404).json({ error: "Member account not found." });
  const summary = await setBirthdayPostLike(
    post.id,
    String(request.user.id),
    false,
  );
  return response.status(200).json({ data: summary });
}

export async function getBirthdayPostComments(request, response) {
  const post = await findPost(request.params.postId, response);
  if (!post) return;
  const comments = await listBirthdayPostComments(post.id);
  return response.status(200).json({ data: comments });
}

export async function postBirthdayComment(request, response) {
  const post = await findPost(request.params.postId, response);
  if (!post) return;
  const body =
    typeof request.body?.body === "string" ? request.body.body.trim() : "";
  if (!body || body.length > 1000) {
    return response.status(400).json({
      error: "Comments must contain between 1 and 1000 characters.",
    });
  }
  const user = await findActiveUserById(String(request.user.id));
  if (!user) return response.status(404).json({ error: "Member account not found." });
  const comment = await createBirthdayPostComment({
    postId: post.id,
    userId: String(request.user.id),
    memberName: user.fullName,
    body,
  });
  return response.status(201).json({ data: comment });
}

export async function updateBirthdayPostController(request, response) {
  const post = await findPost(request.params.postId, response);
  if (!post) return;
  const isOwnPost = String(post.memberId) === String(request.user.id);
  if (!birthdayPostManagers.has(request.user.role) && !isOwnPost) {
    return response.status(403).json({
      error: "Your account role cannot edit birthday posts.",
    });
  }
  const caption =
    typeof request.body?.caption === "string"
      ? request.body.caption.trim()
      : "";
  const photo = request.body?.photo;
  if (
    !caption ||
    caption.length > 280 ||
    (photo !== null && typeof photo !== "string")
  ) {
    return response.status(400).json({
      error: "A birthday caption and valid photo value are required.",
    });
  }
  const updated = await updateBirthdayPost(post.id, {
    photo: typeof photo === "string" ? photo || null : null,
    caption,
  });
  return response.status(200).json({ data: updated });
}

export async function deleteBirthdayPostController(request, response) {
  if (!birthdayPostManagers.has(request.user.role)) {
    return response.status(403).json({
      error: "Your account role cannot remove birthday posts.",
    });
  }
  const post = await findPost(request.params.postId, response);
  if (!post) return;
  await deleteBirthdayPost(post.id);
  return response.status(200).json({ data: { id: post.id } });
}
