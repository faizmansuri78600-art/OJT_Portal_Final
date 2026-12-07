// Values are EXACTLY what is stored in users.role. Never write role strings anywhere else.
const ROLES = {
  STUDENT: "Student",
  COMPANY: "CompanyCoordinator",
  MENTOR: "Faculty",
  COORDINATOR: "CollegeCoordinator",
  ADMIN: "Administrator",
};

// role -> profile collection model name and the field that links the profile to users._id
const PROFILE_MODEL = {
  [ROLES.STUDENT]: "Student",
  [ROLES.COMPANY]: "CompanyCoordinator",
  [ROLES.MENTOR]: "Faculty",
  [ROLES.COORDINATOR]: "CollegeCoordinator",
  [ROLES.ADMIN]: "Administrator",
};

module.exports = { ROLES, PROFILE_MODEL };
