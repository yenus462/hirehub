const { z } = require("zod");
const { paginationQuery } = require("./common");

// ?unread=true &page=2 &pageSize=10.  Without "unread", every notification is listed.
const notificationsQuery = paginationQuery.extend({
  unread: z.enum(["true"], { message: "unread must be true." }).optional(),
});

module.exports = { notificationsQuery };