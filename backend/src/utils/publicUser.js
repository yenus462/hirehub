// The only user fields that may be sent to the browser. passwordHash is never in this list.
const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  status: true,
  createdAt: true,
};

// Copies only the safe fields from a full user record
function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
  };
}

module.exports = { publicUserSelect, toPublicUser };