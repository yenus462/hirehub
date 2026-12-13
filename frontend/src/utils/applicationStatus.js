// How an application's status is shown to a seeker
export const APPLICATION_STATUS_LABEL = {
  APPLIED: "Applied",
  SHORTLISTED: "Shortlisted",
  INTERVIEW: "Interview",
  SELECTED: "Selected",
  HIRED: "Hired",
  REJECTED: "Not selected",
  WITHDRAWN: "Withdrawn",
};

// Badge colours (see components/Badge.jsx)
export const APPLICATION_STATUS_TONE = {
  APPLIED: "brand",
  SHORTLISTED: "brand",
  INTERVIEW: "warning",
  SELECTED: "success",
  HIRED: "success",
  REJECTED: "danger",
  WITHDRAWN: "neutral",
};

// A sentence that explains what the status means
export const APPLICATION_STATUS_HELP = {
  APPLIED: "Your application was sent. It is waiting for the recruiter to review it.",
  SHORTLISTED: "Good news: the recruiter shortlisted you.",
  INTERVIEW: "You are invited to an interview. The recruiter will contact you.",
  SELECTED: "You were selected for this job.",
  HIRED: "You were hired. Congratulations!",
  REJECTED: "The recruiter did not choose your application this time. Keep going.",
  WITHDRAWN: "You withdrew this application.",
};

// The tabs on the applications page. value "" means all.
export const APPLICATION_TABS = [
  { value: "", label: "All" },
  { value: "APPLIED", label: "Applied" },
  { value: "SHORTLISTED", label: "Shortlisted" },
  { value: "INTERVIEW", label: "Interview" },
  { value: "SELECTED", label: "Selected" },
  { value: "HIRED", label: "Hired" },
  { value: "REJECTED", label: "Not selected" },
  { value: "WITHDRAWN", label: "Withdrawn" },
];