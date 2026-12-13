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
  "dateOfBirth",
  "birthdayPhoto",
  "birthdayCaption",
  "role",
];

function publicUser(user) {
  return Object.fromEntries(
    publicUserFields.map((field) => [field, user[field]]),
  );
}

function setSessionCookie(response, user) {
  const token = jwt.sign(
    { role: user.role },
    process.env.JWT_SECRET,
    { algorithm: "HS256", subject: user.id, expiresIn: "8h" },
  );

  response.cookie(sessionCookieName, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    maxAge: 8 * 60 * 60 * 1000,
    path: "/",
  });
}

export async function loginUser(request, response) {
  const email =
    typeof request.body?.email === "string"
      ? request.body.email.trim().toLowerCase()
      : "";
  const password =
    typeof request.body?.password === "string" ? request.body.password : "";

  if (!email || !password) {
    return response.status(400).json({ error: "Email and password are required." });
  }

  const user = await findActiveUserByEmail(email);
  const passwordMatches =
    user && Buffer.byteLength(password, "utf8") <= 72
      ? await bcrypt.compare(password, user.passwordHash)
      : false;

  if (!user || !passwordMatches) {
    return response.status(401).json({ error: "Invalid email or password." });
  }

  setSessionCookie(response, user);
  return response.status(200).json({ data: publicUser(user) });
}

export async function getCurrentUser(request, response) {
  const user = await findActiveUserById(request.user.id);
  if (!user) {
    response.clearCookie(sessionCookieName, { path: "/" });
    return response.status(401).json({ error: "Session is no longer valid." });
  }

  return response.status(200).json({ data: publicUser(user) });
}

export async function updateCurrentUser(request, response) {
  const updates = request.body ?? {};
  const user = await updateActiveUser(request.user.id, updates);
  if (!user) {
    return response.status(404).json({ error: "Account not found." });
  }
  return response.status(200).json({ data: publicUser(user) });
}

export async function listUsers(request, response) {
  if (request.user.role !== "secretary") {
    return response.status(403).json({ error: "Only secretaries can list users." });
  }
  const users = await listActiveUsers(
    typeof request.query.search === "string" ? request.query.search : "",
  );
  return response.status(200).json({ data: users });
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
    if (typeof body[field] !== "string" || !body[field].trim()) {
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
    (body.password.length < 8 || Buffer.byteLength(body.password, "utf8") > 72)
  ) {
    errors.password = "Password must be at least 8 characters and at most 72 bytes.";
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
    request.body && typeof request.body === "object" && !Array.isArray(request.body)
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
      ministry: typeof body.ministry === "string" ? body.ministry.trim() : "",
      passwordHash,
    });

    return response.status(201).json({
      data: user,
      message: "Account created successfully.",
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return response.status(409).json({
        error: "An account with that email address or student ID already exists.",
      });
    }
    throw error;
  }
}
