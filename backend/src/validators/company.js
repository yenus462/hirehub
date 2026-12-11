const { z } = require("zod");
const { paginationQuery } = require("./common");

// Optional text. An empty box or a missing field becomes null.
const optionalText = (label, max) =>
  z
    .string()
    .trim()
    .max(max, label + " must be at most " + max + " characters.")
    .nullish()
    .transform((value) => (value ? value : null));

const website = z
  .string()
  .trim()
  .max(200, "Website must be at most 200 characters.")
  .refine((value) => value === "" || /^https?:\/\/\S+\.\S+$/i.test(value), "Website must start with http:// or https://")
  .nullish()
  .transform((value) => (value ? value : null));

const phone = z
  .string()
  .trim()
  .refine((value) => value === "" || /^[0-9+\-\s]{7,15}$/.test(value), "Phone must be 7 to 15 digits (you may use + - and spaces).")
  .nullish()
  .transform((value) => (value ? value : null));

// The whole company is sent every time (PUT). Anything left out is cleared.
// The logo and the address (slug) can never be set here.
const companyBody = z.object({
  name: z.string().trim().min(2, "Company name must be at least 2 characters.").max(100, "Company name must be at most 100 characters."),
  description: optionalText("Description", 2000),
  website,
  location: optionalText("Location", 100),
  industry: optionalText("Industry", 100),
  size: optionalText("Company size", 50),
});

const recruiterProfileBody = z.object({
  jobTitle: optionalText("Job title", 100),
  phone,
});

const slugParams = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Company address is required.")
    .max(120, "Company address is too long.")
    .regex(/^[a-z0-9-]+$/, "Invalid company address."),
});

const companyListQuery = paginationQuery.extend({
  search: z.string().trim().max(100, "Search is too long (maximum 100 characters).").optional(),
});

module.exports = { companyBody, recruiterProfileBody, slugParams, companyListQuery };