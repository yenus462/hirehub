// Turns any error into a message that is safe and useful to show on screen
export function getErrorMessage(error) {
  const message = error?.response?.data?.error?.message;
  if (message) return message;
  if (error?.request) return "Cannot reach the server. Please check your connection and try again.";
  return "Something went wrong. Please try again.";
}

// The backend sends field problems as: error.details = [{ field, message }]
export function getFieldErrors(error) {
  const details = error?.response?.data?.error?.details;
  return Array.isArray(details) ? details : [];
}