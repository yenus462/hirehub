// How a job's status is shown to a recruiter
export const JOB_STATUS_LABEL = {
  DRAFT: "Draft",
  OPEN: "Open",
  CLOSED: "Closed",
  REMOVED: "Removed",
};

// Badge colours (see components/Badge.jsx)
export const JOB_STATUS_TONE = {
  DRAFT: "neutral",
  OPEN: "success",
  CLOSED: "warning",
  REMOVED: "danger",
};

export const JOB_STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "DRAFT", label: "Drafts" },
  { value: "OPEN", label: "Open" },
  { value: "CLOSED", label: "Closed" },
  { value: "REMOVED", label: "Removed" },
];