import { getErrorMessage, getFieldErrors } from "./errors";

// Puts the server's field problems on the right inputs of a react-hook-form form.
// fieldNames lists the fields the form has. Returns a general message for anything that
// cannot be attached to a field (or an empty text when every problem was attached).
export function applyServerError(error, setError, fieldNames) {
  const problems = getFieldErrors(error);
  if (problems.length === 0) return getErrorMessage(error);

  const general = [];
  for (const item of problems) {
    // "skills.3" belongs to the "skills" field
    const name = String(item.field).split(".")[0];
    if (fieldNames.includes(name)) setError(name, { message: item.message });
    else general.push(item.message);
  }

  return general.join(" ");
}