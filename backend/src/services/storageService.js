const crypto = require("crypto");
const { v2: cloudinary } = require("cloudinary");
const env = require("../config/env");
const AppError = require("../utils/AppError");

if (env.cloudinary.configured) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

function requireConfigured() {
  if (!env.cloudinary.configured) {
    throw new AppError("File storage is not configured on this server.", 503);
  }
}

// A random name, so file addresses cannot be guessed
function randomName() {
  return crypto.randomBytes(12).toString("hex");
}

function sendToCloudinary(buffer, options) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) reject(error);
      else resolve(result);
    });
    stream.end(buffer);
  });
}

// Stores a picture. Large pictures are shrunk to at most 1200 by 1200 pixels.
// folder example: "logos" or "photos". Returns { url, publicId, resourceType }.
async function uploadImage(buffer, folder) {
  requireConfigured();
  try {
    const result = await sendToCloudinary(buffer, {
      folder: "hirehub/" + folder,
      public_id: randomName(),
      resource_type: "image",
      transformation: [{ width: 1200, height: 1200, crop: "limit" }],
    });
    return { url: result.secure_url, publicId: result.public_id, resourceType: "image" };
  } catch (error) {
    console.error("Cloudinary image upload failed:", error && error.message ? error.message : error);
    throw new AppError("The file could not be stored. Please try again.", 502);
  }
}

// Stores a PDF as a "raw" file. Cloudinary needs the extension inside the public id for raw files.
async function uploadDocument(buffer, folder) {
  requireConfigured();
  try {
    const result = await sendToCloudinary(buffer, {
      folder: "hirehub/" + folder,
      public_id: randomName() + ".pdf",
      resource_type: "raw",
    });
    return { url: result.secure_url, publicId: result.public_id, resourceType: "raw" };
  } catch (error) {
    console.error("Cloudinary document upload failed:", error && error.message ? error.message : error);
    throw new AppError("The file could not be stored. Please try again.", 502);
  }
}

// Turns a stored address back into what Cloudinary needs to delete the file.
// It refuses addresses that do not belong to OUR Cloudinary account. Returns null in that case.
function parseCloudinaryUrl(url, cloudName) {
  if (typeof url !== "string" || !cloudName) return null;

  const prefix = "https://res.cloudinary.com/" + cloudName + "/";
  if (!url.startsWith(prefix)) return null;

  const match = url.slice(prefix.length).match(/^(image|raw)\/upload\/(?:v\d+\/)?(.+)$/);
  if (!match) return null;

  let publicId = decodeURIComponent(match[2].split("?")[0]);
  // Pictures are stored without an extension in their id. Raw files keep it.
  if (match[1] === "image") publicId = publicId.replace(/\.[a-z0-9]+$/i, "");

  return { resourceType: match[1], publicId };
}

// Deletes a stored file by its address. It never throws, because a failed cleanup must not break a request.
// Returns true only when the file was deleted.
async function deleteByUrl(url) {
  const parsed = parseCloudinaryUrl(url, env.cloudinary.cloudName);
  if (!parsed || !env.cloudinary.configured) return false;

  try {
    const result = await cloudinary.uploader.destroy(parsed.publicId, {
      resource_type: parsed.resourceType,
      invalidate: true,
    });
    return result.result === "ok";
  } catch (error) {
    console.error("Cloudinary delete failed:", error && error.message ? error.message : error);
    return false;
  }
}

module.exports = { uploadImage, uploadDocument, deleteByUrl, parseCloudinaryUrl };