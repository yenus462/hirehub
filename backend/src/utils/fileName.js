// Cleans the name of an uploaded document so it is safe to store and show.
// Always returns a name ending in ".pdf", with no folders and no strange characters.
function cleanFileName(original, fallback = "CV") {
  let name = typeof original === "string" ? original : "";

  // Some servers read UTF-8 names as latin1, which garbles non-English letters.
  // If every character fits in one byte and re-reading the bytes as UTF-8 makes sense, we repair it.
  if (name && [...name].every((character) => character.charCodeAt(0) <= 0xff)) {
    const repaired = Buffer.from(name, "latin1").toString("utf8");
    if (!repaired.includes("\uFFFD")) name = repaired;
  }

  name = name.split(/[\\/]/).pop() || ""; // only the last part of a path
  name = name.replace(/\.[A-Za-z0-9]{1,5}$/, ""); // any extension is replaced by .pdf
  name = name.replace(/[^\p{L}\p{N} ._()-]/gu, ""); // keep letters, numbers, spaces and . _ ( ) -
  name = name.replace(/\s+/g, " ").replace(/^[. ]+/, "").slice(0, 70).trim();

  return (name || fallback) + ".pdf";
}

module.exports = { cleanFileName };