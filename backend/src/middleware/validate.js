const AppError = require("../utils/AppError");

// Checks the request against Zod schemas BEFORE the controller runs.
// Usage:  router.post("/", validate({ body: mySchema }), controller)
// Clean, converted values are placed in req.validated.body / .query / .params.
// (Express 5 does not allow replacing req.query, so we use req.validated instead.)
function validate(schemas) {
  return (req, res, next) => {
    const validated = {};
    const problems = [];

    for (const part of ["body", "query", "params"]) {
      if (!schemas[part]) continue;

      const result = schemas[part].safeParse(req[part] ?? {});
      if (result.success) {
        validated[part] = result.data;
      } else {
        for (const issue of result.error.issues) {
          const prefix = part === "body" ? "" : part + ".";
          problems.push({
            field: (prefix + issue.path.join(".")).replace(/\.$/, "") || part,
            message: issue.message,
          });
        }
      }
    }

    if (problems.length > 0) {
      return next(new AppError("Please correct the highlighted fields.", 400, problems));
    }

    req.validated = validated;
    next();
  };
}

module.exports = validate;