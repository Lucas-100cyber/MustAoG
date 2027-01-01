
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config({ path: new URL("../../.env", import.meta.url) });

import {
  createUser,
  findActiveUserByEmail,
  findActiveUserById,
  findActiveUserCredentialsById,
  updateActiveUser,
  updateActiveUserPassword,
  listActiveUsers,
  listTodaysBirthdays as fetchTodaysBirthdays,
  anonymizeActiveUser,
} from "../models/userRepository.js";
import { normalizeDepartmentList } from "../models/userDepartmentRepository.js";
import { roleHasCapability } from "../constants/roles.js";

const sessionCookieName = "must_aog_session";
const isProduction = process.env.NODE_ENV === "production";
const configuredSameSite = (process.env.COOKIE_SAME_SITE || "")
  .trim()
  .toLowerCase();
const isCrossSiteDeployment =
  configuredSameSite === "none" ||
  (configuredSameSite !== "lax" &&
    (isProduction || process.env.RENDER === "true"));
const sessionCookieSameSite = isCrossSiteDeployment ? "none" : "lax";
const sessionCookieSecure = isProduction || isCrossSiteDeployment;
const profileAvatarIds = new Set([
  "ocean",
  "coral",
  "sunrise",
  "forest",
  "violet",
  "sky",
  "amber",
  "berry",
]);
const maxProfilePhotoLength = 1_680_000;

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET must be configured.");
}

const publicUserFields = [
  "id",
  "fullName",
  "email",
  "phone",
  "studentId",
  "department",
  "departments",
  "programme",
  "yearOfStudy",
  "cellGroup",
  "dateOfBirth",
  "profilePhoto",
  "birthdayPhoto",
  "birthdayCaption",
  "birthdayContentUpdatedAt",
  "role",
];

function publicUser(user) {
  return Object.fromEntries(
    publicUserFields.map((field) => [field, user[field]]),
  );
}

function createSessionToken(user, rememberMe) {
  const options = {
    algorithm: "HS256",
    subject: user.id,
  };

  if (!rememberMe) {
    options.expiresIn = "8h";
  }

  return jwt.sign(
    { role: user.role },
    process.env.JWT_SECRET,
    options,
  );
}

function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: sessionCookieSecure,
    sameSite: sessionCookieSameSite,
    path: "/",
  };
}

function setSessionCookie(response, token, rememberMe) {
  const cookieOptions = sessionCookieOptions();

  if (rememberMe) {
    cookieOptions.maxAge = 365 * 24 * 60 * 60 * 1000;
  }

  response.cookie(sessionCookieName, token, cookieOptions);
}

function clearSessionCookie(response) {
  response.clearCookie(sessionCookieName, sessionCookieOptions());
}

export async function loginUser(request, response) {
  const email =
    typeof request.body?.email === "string"
      ? request.body.email.trim().toLowerCase()
      : "";

  const password =
    typeof request.body?.password === "string"
      ? request.body.password
      : "";

  if (!email || !password) {
    return response.status(400).json({
      error: "Email and password are required.",
    });
  }

  const user = await findActiveUserByEmail(email);

  const passwordMatches =
    user && Buffer.byteLength(password, "utf8") <= 72
      ? await bcrypt.compare(password, user.passwordHash)
      : false;

  if (!user || !passwordMatches) {
    return response.status(401).json({
      error: "Invalid email or password.",
    });
  }

  const rememberMe = request.body?.rememberMe === true;
  const token = createSessionToken(user, rememberMe);

  // Native apps rely on the bearer token; browsers use both the HttpOnly
  // cookie and the token fallback for cross-site deployments such as Render.
  if (
    request.get("x-app-platform") !== "android" &&
    request.get("x-app-platform") !== "ios"
  ) {
    setSessionCookie(response, token, rememberMe);
  }

  return response.status(200).json({
    data: {
      ...publicUser(user),
      token,
    },
  });
}

export async function getCurrentUser(request, response) {
  const user = await findActiveUserById(request.user.id);

  if (!user) {
    clearSessionCookie(response);

    return response.status(401).json({
      error: "Session is no longer valid.",
    });
  }

  return response.status(200).json({
    data: publicUser(user),
  });
}

export async function updateCurrentUser(request, response) {
  const updates = request.body ?? {};
  const profileFields = {
    phone: 32,
    studentId: 64,
    department: 100,
    programme: 150,
    yearOfStudy: 32,
    cellGroup: 100,
  };
  const errors = {};

  for (const [field, maxLength] of Object.entries(profileFields)) {
    if (updates[field] === undefined) continue;
    if (typeof updates[field] !== "string") {
      errors[field] = "Enter a valid value.";
    } else if (updates[field].trim().length > maxLength) {
      errors[field] = `Must be ${maxLength} characters or fewer.`;
    }
  }

  let normalizedDepartments;
  if (updates.departments !== undefined) {
    if (!Array.isArray(updates.departments)) {
      errors.departments = "Choose valid departments.";
    } else if (updates.departments.length > 20) {
      errors.departments = "Choose up to 20 departments.";
    } else if (
      updates.departments.some(
        (department) =>
          typeof department !== "string" ||
          !department.trim() ||
          department.trim().length > 100,
      )
    ) {
      errors.departments =
        "Each department must be 1 to 100 characters.";
    } else {
      normalizedDepartments = normalizeDepartmentList(updates.departments);
    }
  } else if (typeof updates.department === "string") {
    normalizedDepartments = normalizeDepartmentList([updates.department]);
  }

  if (
    updates.dateOfBirth !== undefined &&
    typeof updates.dateOfBirth !== "string"
  ) {
    errors.dateOfBirth = "Enter a valid date.";
  }

  if (updates.profilePhoto !== undefined) {
    if (typeof updates.profilePhoto !== "string") {
      errors.profilePhoto = "Choose a valid profile picture.";
    } else if (updates.profilePhoto.length > maxProfilePhotoLength) {
      errors.profilePhoto = "The profile picture is too large.";
    } else {
      const avatarMatch = /^avatar:([a-z0-9-]+)$/.exec(updates.profilePhoto);
      const isAvatar = avatarMatch && profileAvatarIds.has(avatarMatch[1]);
      const isImageData = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(
        updates.profilePhoto,
      );
      if (updates.profilePhoto !== "" && !isAvatar && !isImageData) {
        errors.profilePhoto = "Choose a valid profile picture.";
      }
    }
  }

  if (Object.keys(errors).length > 0) {
    return response.status(400).json({
      error: "Please correct the profile details.",
      fields: errors,
    });
  }

  if (request.user.role === "cell-admin" && updates.cellGroup !== undefined) {
    return response.status(403).json({
      error: "Cell administrators cannot be assigned to a cell group.",
    });
  }

  const profileUpdates = { ...updates };
  delete profileUpdates.department;
  if (normalizedDepartments !== undefined) {
    profileUpdates.departments = normalizedDepartments;
  }

  let user;
  try {
    user = await updateActiveUser(request.user.id, profileUpdates);
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY" && updates.studentId !== undefined) {
      return response.status(409).json({
        error: "That student ID is already associated with another account.",
      });
    }
    throw error;
  }

  if (!user) {
    return response.status(404).json({
      error: "Account not found.",
    });
  }

  return response.status(200).json({
    data: publicUser(user),
  });
}

export async function changePassword(request, response) {
  const { currentPassword, newPassword } = request.body ?? {};

  if (
    typeof currentPassword !== "string" ||
    !currentPassword ||
    typeof newPassword !== "string" ||
    !newPassword
  ) {
    return response.status(400).json({
      error: "Current and new passwords are required.",
    });
  }

  if (
    newPassword.length < 8 ||
    Buffer.byteLength(newPassword, "utf8") > 72
  ) {
    return response.status(400).json({
      error: "New password must be at least 8 characters and at most 72 bytes.",
    });
  }

  const credentials = await findActiveUserCredentialsById(request.user.id);
  if (!credentials) {
    return response.status(400).json({
      error: "Account not found.",
    });
  }

  const currentMatches =
    Buffer.byteLength(currentPassword, "utf8") <= 72 &&
    (await bcrypt.compare(currentPassword, credentials.passwordHash));

  if (!currentMatches) {
    return response.status(400).json({
      error: "Current password is incorrect.",
    });
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  const updated = await updateActiveUserPassword(request.user.id, passwordHash);
  if (!updated) {
    return response.status(400).json({
      error: "Account not found.",
    });
  }

  return response.status(200).json({
    data: { updated: true },
    message: "Password updated successfully.",
  });
}

const accountDeletionReasons = new Set([
  "no-longer-using",
  "duplicate-account",
  "privacy-concerns",
  "other",
]);

export async function deleteCurrentUser(request, response) {
  const { reason, otherReason } = request.body ?? {};
  if (
    typeof reason !== "string" ||
    !accountDeletionReasons.has(reason) ||
    (reason === "other" &&
      (typeof otherReason !== "string" ||
        otherReason.trim().length === 0 ||
        otherReason.trim().length > 500))
  ) {
    return response.status(400).json({
      error: "Choose a reason for deleting your account.",
    });
  }

  const deleted = await anonymizeActiveUser(request.user.id);
  if (!deleted) {
    clearSessionCookie(response);
    return response.status(401).json({
      error: "This account is no longer active.",
    });
  }

  clearSessionCookie(response);
  return response.status(204).end();
}

export async function listUsers(request, response) {
  if (!roleHasCapability(request.user.role, "secretary:manage-users")) {
    return response.status(403).json({
      error: "Only secretaries can list users.",
    });
  }

  const users = await listActiveUsers(
    typeof request.query.search === "string"
      ? request.query.search
      : "",
  );

  return response.status(200).json({
    data: users,
  });
}

export async function listTodaysBirthdays(request, response) {
  if (!roleHasCapability(request.user.role, "secretary:manage-users")) {
    return response.status(403).json({
      error: "Only secretaries can view today's birthdays.",
    });
  }

  const users = await fetchTodaysBirthdays();
  return response.status(200).json({
    data: users,
  });
}

export function logoutUser(_request, response) {
  clearSessionCookie(response);
  return response.status(204).end();
}

const requiredFields = [
  "fullName",
  "email",
  "password",
];

const maxLengths = {
  fullName: 120,
  email: 254,
};

function validateRegistration(body) {
  const errors = {};

  for (const field of requiredFields) {
    if (
      typeof body[field] !== "string" ||
      !body[field].trim()
    ) {
      errors[field] = "This field is required.";
    }
  }

  for (const [field, maxLength] of Object.entries(maxLengths)) {
    if (
      body[field] !== undefined &&
      typeof body[field] === "string" &&
      body[field].trim().length > maxLength
    ) {
      errors[field] = `Must be ${maxLength} characters or fewer.`;
    }
  }

  if (
    typeof body.email === "string" &&
    body.email.trim() &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())
  ) {
    errors.email = "Enter a valid email address.";
  }

  if (
    typeof body.password === "string" &&
    (
      body.password.length < 8 ||
      Buffer.byteLength(body.password, "utf8") > 72
    )
  ) {
    errors.password =
      "Password must be at least 8 characters and at most 72 bytes.";
  }

  return errors;
}

export async function registerUser(request, response) {
  const body =
    request.body &&
    typeof request.body === "object" &&
    !Array.isArray(request.body)
      ? request.body
      : {};

  const errors = validateRegistration(body);

  if (Object.keys(errors).length > 0) {
    return response.status(400).json({
      error: "Please correct the registration details.",
      fields: errors,
    });
  }

  const passwordHash = await bcrypt.hash(body.password, 12);

  try {
    const user = await createUser({
      fullName: body.fullName.trim(),
      email: body.email.trim().toLowerCase(),
      passwordHash,
    });

    const token = createSessionToken(user, false);
    if (
      request.get("x-app-platform") !== "android" &&
      request.get("x-app-platform") !== "ios"
    ) {
      setSessionCookie(response, token, false);
    }

    return response.status(201).json({
      data: {
        ...publicUser(user),
        token,
      },
      message: "Account created successfully.",
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return response.status(409).json({
        error: "An account with that email address already exists.",
      });
    }

    throw error;
  }
}
