// One shared Prisma client for the whole backend.
// Every service imports this instead of creating its own connection.
require("./env");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

module.exports = prisma;