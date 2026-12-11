// "Nile Tech Solutions!" becomes "nile-tech-solutions". Accents are removed.
// Names with no Latin letters (for example Amharic) give an empty text, so callers add a fallback.
function slugify(text) {
  return String(text)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

module.exports = { slugify };