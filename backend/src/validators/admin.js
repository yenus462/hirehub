const { z } = require("zod");
const { Role, AccountStatus } = require("@prisma/client");
const { paginationQuery } = require("./common");

// The allowed values come straight from the database enums, so they can never get out of step
const ROLES = Object.values(Role);
const ACCOUNT_STATUSES = Object.values(AccountStatus);

const search = z.string().trim().max(100, "Search is too long (maximum 100 characters).").optional();

// ?role=RECRUITER &status=SUSPENDED &search=abel &sort=name &page=2 &pageSize=10
const adminUsersQuery = paginationQuery.extend({
  role: z.enum(ROLES, { message: "role must be one of: " + ROLES.join(", ") + "." }).optional(),
  status: z.enum(ACCOUNT_STATUSES, { message: "status must be one of: " + ACCOUNT_STATUSES.join(", ") + "." }).optional(),
  search,
  sort: z.enum(["newest", "oldest", "name"], { message: "sort must be newest, oldest or name." }).default("newest"),
});

// ?search=nile &sort=jobs &page=2 &pageSize=10
const adminCompaniesQuery = paginationQuery.extend({
  search,
  sort: z.enum(["name", "newest", "jobs"], { message: "sort must be name, newest or jobs." }).default("name"),
});

module.exports = { adminUsersQuery, adminCompaniesQuery };