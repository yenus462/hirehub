const AppError = require("../utils/AppError");

// Runs when no route matched the request
function notFound(req, res, next) {
  next(new AppError("Route not found: " + req.method + " " + req.originalUrl, 404));
}

// Runs for every error and always answers with the same JSON shape:
// { "error": { "message": "...", "details": [...] } }   (details only when there are any)
function errorHandler(err, req, res, next) {
  let status = err.statusCode || 500;
  let message = err.message;
  let details = err.details;

  if (err.type === "entity.parse.failed") {
    status = 400;
    message = "Invalid JSON in request body.";
  } else if (err.type === "entity.too.large") {
    status = 413;
    message = "Request body is too large.";
  } else if (err.code === "P2002") {
    // Prisma: a unique rule was broken (for example a duplicate email or application)
    status = 409;
    message = "That value already exists.";
  } else if (err.code === "P2025") {
    status = 404;
    message = "Record not found.";
  } else if (err.code === "P2003") {
    // Prisma: the record is still referenced by another record
    status = 409;
    message = "This record is still in use and cannot be changed or removed.";
  }

  // Unexpected errors: log the details for us, hide them from the client
  if (status >= 500) {
    console.error(err);
    message = "Something went wrong on the server.";
    details = undefined;
  }

  const body = { error: { message } };
  if (details) body.error.details = details;
  res.status(status).json(body);
}

module.exports = { notFound, errorHandler };