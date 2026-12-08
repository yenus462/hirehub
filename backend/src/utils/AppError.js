// An error we throw on purpose, with an HTTP status code.
// Example: throw new AppError("Job not found.", 404);
// details is optional, for example a list of invalid fields.
class AppError extends Error {
  constructor(message, statusCode = 500, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

module.exports = AppError;