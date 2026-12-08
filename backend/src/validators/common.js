const { z } = require("zod");

// A whole number of 1 or more. z.coerce turns the text "3" from a URL into the number 3.
const positiveInt = z.coerce.number().int().min(1);

// For routes like /api/jobs/:id
const idParams = z.object({ id: positiveInt });

// For lists: ?page=2&pageSize=10 (the page size is capped at 50)
const paginationQuery = z.object({
  page: positiveInt.default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

module.exports = { positiveInt, idParams, paginationQuery };