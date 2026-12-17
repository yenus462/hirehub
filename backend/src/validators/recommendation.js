const { z } = require("zod");

// ?limit=10  (1 to 20)
const recommendationsQuery = z.object({
  limit: z.coerce
    .number()
    .int("limit must be a whole number from 1 to 20.")
    .min(1, "limit must be a whole number from 1 to 20.")
    .max(20, "limit must be a whole number from 1 to 20.")
    .default(10),
});

module.exports = { recommendationsQuery };