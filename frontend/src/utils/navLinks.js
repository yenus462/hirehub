// The links in the navbar, depending on who is looking.
// role is "SEEKER", "RECRUITER", "ADMIN", or null for a visitor.
export function navLinksFor(role) {
  const links = [
    { to: "/", label: "Home", end: true },
    { to: "/jobs", label: "Jobs" },
    { to: "/companies", label: "Companies" },
  ];

  if (role === "SEEKER") {
    links.push({ to: "/seeker/applications", label: "Applications" });
    links.push({ to: "/seeker/saved", label: "Saved" });
    links.push({ to: "/seeker/profile", label: "Profile" });
  }
  if (role === "RECRUITER") {
    links.push({ to: "/recruiter/jobs", label: "My jobs" });
    links.push({ to: "/recruiter/company", label: "Company" });
  }

  return links;
}