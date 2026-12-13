// How complete a seeker profile is, from 0 to 100. The weights add up to exactly 100.
// profile needs: headline, bio, location, phone, photoUrl, cvUrl,
// and the lists education, experiences and skills (only their length is used).
const ITEMS = [
  { label: "Headline", weight: 10, done: (p) => Boolean(p.headline) },
  { label: "About you", weight: 10, done: (p) => Boolean(p.bio) },
  { label: "Location", weight: 5, done: (p) => Boolean(p.location) },
  { label: "Phone", weight: 5, done: (p) => Boolean(p.phone) },
  { label: "Profile photo", weight: 15, done: (p) => Boolean(p.photoUrl) },
  { label: "CV", weight: 20, done: (p) => Boolean(p.cvUrl) },
  { label: "Education", weight: 10, done: (p) => p.education.length > 0 },
  { label: "Work experience", weight: 10, done: (p) => p.experiences.length > 0 },
  { label: "At least 3 skills", weight: 15, done: (p) => p.skills.length >= 3 },
];

// Returns { percent: 65, missing: ["Profile photo", "CV"] }
function profileCompleteness(profile) {
  let percent = 0;
  const missing = [];

  for (const item of ITEMS) {
    if (item.done(profile)) percent += item.weight;
    else missing.push(item.label);
  }

  return { percent, missing };
}

module.exports = { profileCompleteness };