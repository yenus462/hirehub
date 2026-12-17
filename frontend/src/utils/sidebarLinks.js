// The sidebar of each role. Task 37 uses the admin one; Task 38 moves the seeker and recruiter pages here too.
export const SIDEBAR = {
  ADMIN: {
    title: "Administration",
    links: [
      { to: "/admin", label: "Overview", icon: "dashboard", end: true },
      { to: "/admin/users", label: "Users", icon: "users" },
      { to: "/admin/companies", label: "Companies", icon: "building" },
      { to: "/admin/jobs", label: "Jobs", icon: "briefcase" },
      { to: "/admin/categories", label: "Categories", icon: "tag" },
    ],
  },
  SEEKER: {
    title: "Job seeker",
    links: [
      { to: "/seeker", label: "Dashboard", icon: "dashboard", end: true },
      { to: "/seeker/recommendations", label: "Recommended", icon: "sparkles" },
      { to: "/seeker/applications", label: "Applications", icon: "file" },
      { to: "/seeker/saved", label: "Saved jobs", icon: "heart" },
      { to: "/seeker/profile", label: "My profile", icon: "user" },
    ],
  },
  RECRUITER: {
    title: "Recruiter",
    links: [
      { to: "/recruiter", label: "Dashboard", icon: "dashboard", end: true },
      { to: "/recruiter/jobs", label: "My jobs", icon: "briefcase" },
      { to: "/recruiter/company", label: "Company", icon: "building" },
    ],
  },
};