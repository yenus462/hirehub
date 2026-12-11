const multer = require("multer");
const AppError = require("../utils/AppError");
const { detectFileType } = require("../utils/fileSignature");

const MB = 1024 * 1024;

// What each kind of upload allows
const RULES = {
  image: { maxBytes: 2 * MB, allowed: ["jpeg", "png", "webp"], label: "a JPG, PNG or WebP image" },
  document: { maxBytes: 5 * MB, allowed: ["pdf"], label: "a PDF file" },
};

// Usage:  router.post("/logo", authenticate, uploadSingle("logo", "image"), controller)
// Put authenticate BEFORE this, so strangers cannot upload anything.
// The file stays in memory (req.file.buffer). It is never written to the server disk.
function uploadSingle(fieldName, kind) {
  const rule = RULES[kind];
  if (!rule) throw new Error("Unknown upload kind: " + kind);

  const parser = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: rule.maxBytes, files: 1, fields: 5, parts: 6 },
  }).single(fieldName);

  return (req, res, next) => {
    parser(req, res, (error) => {
      if (error) {
        if (error.code === "LIMIT_FILE_SIZE") {
          return next(new AppError("The file is too large. The maximum size is " + rule.maxBytes / MB + " MB.", 413));
        }
        if (error.code === "LIMIT_UNEXPECTED_FILE") {
          return next(new AppError('Unexpected file field. Send the file in a field named "' + fieldName + '".', 400));
        }
        return next(new AppError("The upload could not be read. Please try again.", 400));
      }

      if (!req.file) return next(new AppError("Please choose a file to upload.", 400));

      const detected = detectFileType(req.file.buffer);
      if (!detected || !rule.allowed.includes(detected)) {
        return next(new AppError("The file must be " + rule.label + ".", 400));
      }

      req.file.detectedType = detected;
      next();
    });
  };
}

module.exports = { uploadSingle, RULES };