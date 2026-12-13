const { z } = require("zod");

// One skill name. Letters, numbers, spaces and + # . - / & ( ) only, up to 40 characters.
// Used by jobs and by seeker profiles.
const skillName = z
  .string({ message: "Each skill must be text." })
  .trim()
  .regex(/^[\p{L}\p{N} +#.\-\/&()]{1,40}$/u, "Skill names may contain letters, numbers, spaces and + # . - / & ( ), up to 40 characters.");

module.exports = { skillName };