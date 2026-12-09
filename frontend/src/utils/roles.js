// Where each role lands after logging in
export const ROLE_HOME = {
  SEEKER: "/seeker",
  RECRUITER: "/recruiter",
  ADMIN: "/admin",
};

export const ROLE_LABEL = {
  SEEKER: "Job seeker",
  RECRUITER: "Recruiter",
  ADMIN: "Administrator",
};

export function homeFor(role) {
  return ROLE_HOME[role] || "/";
}