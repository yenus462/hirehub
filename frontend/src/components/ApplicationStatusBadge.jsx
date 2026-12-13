import Badge from "./Badge";
import { APPLICATION_STATUS_LABEL, APPLICATION_STATUS_TONE } from "../utils/applicationStatus";

// A coloured label for an application's status
function ApplicationStatusBadge({ status }) {
  return <Badge tone={APPLICATION_STATUS_TONE[status] || "neutral"}>{APPLICATION_STATUS_LABEL[status] || status}</Badge>;
}

export default ApplicationStatusBadge;