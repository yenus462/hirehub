// The hiring pipeline: which moves a recruiter may make, and what the candidate is told.
// WITHDRAWN is the candidate's own decision, and HIRED is final.
const TRANSITIONS = {
  APPLIED: ["SHORTLISTED", "INTERVIEW", "SELECTED", "REJECTED"],
  SHORTLISTED: ["INTERVIEW", "SELECTED", "REJECTED"],
  INTERVIEW: ["SELECTED", "REJECTED"],
  SELECTED: ["HIRED", "REJECTED"],
  REJECTED: ["SHORTLISTED"],
  HIRED: [],
  WITHDRAWN: [],
};

const LABEL = {
  APPLIED: "Applied",
  SHORTLISTED: "Shortlisted",
  INTERVIEW: "Interview",
  SELECTED: "Selected",
  HIRED: "Hired",
  REJECTED: "Not selected",
  WITHDRAWN: "Withdrawn",
};

// The statuses an application can move to from this one
function allowedNext(status) {
  return (TRANSITIONS[status] || []).slice();
}

function canMove(from, to) {
  return (TRANSITIONS[from] || []).includes(to);
}

// A clear sentence for a move that is not allowed
function moveError(from, to) {
  if (from === "WITHDRAWN") return "The candidate withdrew this application, so it cannot be changed.";
  if (from === "HIRED") return "A hired candidate cannot be moved to another stage.";
  if (from === to) return "This application is already " + LABEL[from] + ".";
  return "An application cannot move from " + LABEL[from] + " to " + LABEL[to] + ".";
}

// What the candidate reads in their notifications
function candidateNotice(status, jobTitle, companyName) {
  const where = jobTitle + " at " + companyName;

  switch (status) {
    case "SHORTLISTED":
      return { title: "You were shortlisted", message: "Good news: " + companyName + " shortlisted you for " + jobTitle + "." };
    case "INTERVIEW":
      return { title: "Interview invitation", message: companyName + " invited you to an interview for " + jobTitle + "." };
    case "SELECTED":
      return { title: "You were selected", message: companyName + " selected you for " + jobTitle + "." };
    case "HIRED":
      return { title: "You are hired", message: "Congratulations! You were hired for " + where + "." };
    case "REJECTED":
      return { title: "Application update", message: companyName + " did not select your application for " + jobTitle + ". Keep going: new jobs are posted every day." };
    default:
      return { title: "Application update", message: "Your application for " + where + " was updated." };
  }
}

module.exports = { TRANSITIONS, LABEL, allowedNext, canMove, moveError, candidateNotice };