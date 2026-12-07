// Values equal users.role in the database.
export const ROLES = {
  STUDENT: "Student",
  COMPANY: "CompanyCoordinator",
  MENTOR: "Faculty",
  COORDINATOR: "CollegeCoordinator",
  ADMIN: "Administrator",
};

// role -> URL prefix
export const ROLE_PREFIX = {
  [ROLES.STUDENT]: "/student",
  [ROLES.COMPANY]: "/company",
  [ROLES.MENTOR]: "/mentor",
  [ROLES.COORDINATOR]: "/coordinator",
  [ROLES.ADMIN]: "/admin",
};
