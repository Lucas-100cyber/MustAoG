
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config({ path: new URL("../../.env", import.meta.url) });

import {
  createUser,
  findActiveUserByEmail,
  findActiveUserById,
  updateActiveUser,
  listActiveUsers,
  listTodaysBirthdays as fetchTodaysBirthdays,
} from "../models/userRepository.js";

const sessionCookieName = "must_aog_session";
const isProduction = process.env.NODE_ENV === "production";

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
  "programme",
  "yearOfStudy",
  "cellGroup",
  "dateOfBirth",
  "ministry",
  "birthdayPhoto",
  "birthdayCaption",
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

function setSessionCookie(response, token, rememberMe) {
  const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
  };

  if (rememberMe) {
    cookieOptions.maxAge = 365 * 24 * 60 * 60 * 1000;
  }

  response.cookie(sessionCookieName, token, cookieOptions);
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

  // Native apps receive a bearer token instead of relying on cookies.
  if (
    request.get("x-app-platform") === "android" ||
    request.get("x-app-platform") === "ios"
  ) {
    return response.status(200).json({
      data: {
        ...publicUser(user),
        token,
      },
    });
  }

  // Website continues using HTTP-only cookie authentication.
  setSessionCookie(response, token, rememberMe);

  return response.status(200).json({
    data: publicUser(user),
  });
}

export async function getCurrentUser(request, response) {
  const user = await findActiveUserById(request.user.id);

  if (!user) {
    response.clearCookie(sessionCookieName, {
      path: "/",
    });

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

  const user = await updateActiveUser(request.user.id, updates);

  if (!user) {
    return response.status(404).json({
      error: "Account not found.",
    });
  }

  return response.status(200).json({
    data: publicUser(user),
  });
}

export async function listUsers(request, response) {
  if (request.user.role !== "secretary") {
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
  if (request.user.role !== "secretary") {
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
  response.clearCookie(sessionCookieName, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
  });

  return response.status(204).end();
}

const requiredFields = [
  "fullName",
  "email",
  "phone",
  "studentId",
  "department",
  "programme",
  "yearOfStudy",
  "cellGroup",
  "dateOfBirth",
  "password",
  "confirmPassword",
];

const maxLengths = {
  fullName: 120,
  email: 254,
  phone: 32,
  studentId: 64,
  department: 100,
  programme: 150,
  yearOfStudy: 32,
  cellGroup: 100,
  ministry: 100,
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

  if (
    typeof body.password === "string" &&
    typeof body.confirmPassword === "string" &&
    body.password !== body.confirmPassword
  ) {
    errors.confirmPassword = "Passwords do not match.";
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
      phone: body.phone.trim(),
      studentId: body.studentId.trim(),
      department: body.department.trim(),
      programme: body.programme.trim(),
      yearOfStudy: body.yearOfStudy.trim(),
      cellGroup: body.cellGroup.trim(),
      ministry:
        typeof body.ministry === "string"
          ? body.ministry.trim()
          : "",
      dateOfBirth: body.dateOfBirth.trim(),
      passwordHash,
    });

    return response.status(201).json({
      data: user,
      message: "Account created successfully.",
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return response.status(409).json({
        error:
          "An account with that email address or student ID already exists.",
      });
    }

    throw error;
  }
}
