const { z } = require("zod");

// ?days=30  (1 to 90)
const analyticsQuery = z.object({
  days: z.coerce
    .number()
    .int("days must be a whole number from 1 to 90.")
    .min(1, "days must be a whole number from 1 to 90.")
    .max(90, "days must be a whole number from 1 to 90.")
    .default(30),
});

module.exports = { analyticsQuery };