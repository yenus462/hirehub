// Turns page and pageSize into the skip and take values Prisma needs
function toSkipTake(page, pageSize) {
  return { skip: (page - 1) * pageSize, take: pageSize };
}

// The pagination block sent back to the browser
function buildPagination(page, pageSize, total) {
  return { page, pageSize, total, totalPages: Math.ceil(total / pageSize) };
}

module.exports = { toSkipTake, buildPagination };