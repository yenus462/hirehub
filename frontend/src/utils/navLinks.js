// The links in the navbar, depending on who is looking.
// role is "SEEKER", "RECRUITER", "ADMIN", or null for a visitor.
export function navLinksFor(role) {
  const links = [
    { to: "/", label: "Home", end: true },
    { to: "/jobs", label: "Jobs" },
  ];

  if (role === "SEEKER") links.push({ to: "/seeker/saved", label: "Saved jobs" });
  if (role === "RECRUITER") links.push({ to: "/recruiter/jobs", label: "My jobs" });

  return links;
}