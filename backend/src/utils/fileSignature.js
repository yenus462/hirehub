// Looks at the first bytes of a file to see what it REALLY is.
// A browser's "this is a PNG" claim is not trusted, because anyone can fake it.
// Returns "jpeg", "png", "webp", "pdf", or null when the file is none of these.
function detectFileType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "jpeg";

  const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buffer.subarray(0, 8).equals(pngSignature)) return "png";

  if (buffer.subarray(0, 4).toString("latin1") === "RIFF" && buffer.subarray(8, 12).toString("latin1") === "WEBP") {
    return "webp";
  }

  if (buffer.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf";

  return null;
}

module.exports = { detectFileType };