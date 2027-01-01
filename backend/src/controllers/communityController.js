import {
  createAcademicSemester,
  getCommunityOverview as readCommunityOverview,
  listAcademicSemesters,
} from "../models/communityRepository.js";
import { roles } from "../constants/roles.js";

const semesterManagers = new Set([
  roles.CELL_ADMIN,
  roles.CELL_DIRECTOR,
  roles.CHURCH_ADMIN,
  roles.DEPARTMENT_DIRECTOR,
  roles.SUPERADMIN,
  roles.PROGRAM_COORDINATOR,
  roles.SECRETARY,
  roles.VICE_SECRETARY,
]);

export async function getCommunityOverview(_request, response) {
  const overview = await readCommunityOverview();
  return response.status(200).json({ data: overview });
}

export async function getAcademicSemesters(_request, response) {
  const semesters = await listAcademicSemesters();
  return response.status(200).json({ data: semesters });
}

export async function createAcademicSemesterController(request, response) {
  if (!semesterManagers.has(request.user.role)) {
    return response.status(403).json({
      error: "Your account role cannot manage academic semesters.",
    });
  }
  const name =
    typeof request.body?.name === "string" ? request.body.name.trim() : "";
  const startsAt =
    typeof request.body?.startsAt === "string"
      ? request.body.startsAt.trim()
      : "";
  const endsAt =
    typeof request.body?.endsAt === "string" ? request.body.endsAt.trim() : "";
  const academicYear =
    typeof request.body?.academicYear === "string"
      ? request.body.academicYear.trim()
      : "";
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  if (!name || !datePattern.test(startsAt) || !datePattern.test(endsAt) || !academicYear) {
    return response.status(400).json({
      error: "Semester name, academic year, start date, and end date are required.",
    });
  }
  if (endsAt < startsAt) {
    return response.status(400).json({
      error: "The semester end date must be on or after the start date.",
    });
  }
  try {
    const semester = await createAcademicSemester({
      name,
      startsAt,
      endsAt,
      academicYear,
    });
    return response.status(201).json({ data: semester });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return response.status(409).json({
        error: "That semester name already exists for this academic year.",
      });
    }
    throw error;
  }
}
