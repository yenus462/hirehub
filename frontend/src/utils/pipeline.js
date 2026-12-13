// The stages of the hiring pipeline, in order. The server enforces which moves are allowed.
export const PIPELINE_STAGES = ["APPLIED", "SHORTLISTED", "INTERVIEW", "SELECTED", "HIRED"];

const MOVE_LABEL = {
  SHORTLISTED: "Shortlist",
  INTERVIEW: "Invite to interview",
  SELECTED: "Select candidate",
  HIRED: "Mark as hired",
  REJECTED: "Not selected",
};

// The text of a status button. Moving a rejected candidate back is "Reconsider".
export function moveLabel(from, to) {
  if (from === "REJECTED" && to === "SHORTLISTED") return "Reconsider (shortlist)";
  return MOVE_LABEL[to] || to;
}

// Final or sad moves need an "Are you sure?". Other moves return null (no question).
export function confirmFor(to, name) {
  if (to === "REJECTED") {
    return {
      title: "Mark as not selected?",
      message: name + " will be told that their application was not selected. You can reconsider them later.",
      confirmLabel: "Not selected",
      danger: true,
    };
  }
  if (to === "HIRED") {
    return {
      title: "Mark as hired?",
      message: name + " will be told they are hired. Hiring is final and cannot be undone.",
      confirmLabel: "Mark as hired",
      danger: false,
    };
  }
  return null;
}