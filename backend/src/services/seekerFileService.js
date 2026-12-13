const prisma = require("../config/prisma");
const AppError = require("../utils/AppError");
const storage = require("./storageService");
const { cleanFileName } = require("../utils/fileName");
const { ensureProfile, getProfile } = require("./seekerProfileService");

// The id and the current file addresses of this seeker's profile
async function loadFileState(userId) {
  const { id } = await ensureProfile(userId);
  return prisma.seekerProfile.findUnique({ where: { id }, select: { id: true, photoUrl: true, cvUrl: true } });
}

// Puts a freshly uploaded file on the profile.
// The profile changes ONLY if it still has the old address (compare-and-swap), so two uploads at the
// same time cannot both win. The loser's new file is deleted again, so no orphan files are left.
async function swapFile(userId, urlField, uploaded, extraData) {
  let changed;
  let oldUrl;

  try {
    const current = await loadFileState(userId);
    oldUrl = current[urlField];
    changed = await prisma.seekerProfile.updateMany({
      where: { id: current.id, [urlField]: oldUrl },
      data: { [urlField]: uploaded.url, ...extraData },
    });
  } catch (error) {
    await storage.deleteByUrl(uploaded.url); // do not leave an unused file behind
    throw error;
  }

  if (changed.count !== 1) {
    await storage.deleteByUrl(uploaded.url);
    throw new AppError("Your file was just changed from another place. Please try again.", 409);
  }

  if (oldUrl) await storage.deleteByUrl(oldUrl);
}

// Clears a file from the profile and deletes it from storage. Removing nothing is harmless.
async function removeFile(userId, urlField, clearData) {
  const current = await loadFileState(userId);
  const oldUrl = current[urlField];

  if (oldUrl) {
    const changed = await prisma.seekerProfile.updateMany({
      where: { id: current.id, [urlField]: oldUrl },
      data: { [urlField]: null, ...clearData },
    });
    if (changed.count === 1) await storage.deleteByUrl(oldUrl);
  }

  return getProfile(userId);
}

async function setPhoto(userId, buffer) {
  const uploaded = await storage.uploadImage(buffer, "photos");
  await swapFile(userId, "photoUrl", uploaded, {});
  return getProfile(userId);
}

function removePhoto(userId) {
  return removeFile(userId, "photoUrl", {});
}

async function setCv(userId, buffer, originalName) {
  const uploaded = await storage.uploadDocument(buffer, "cvs");
  await swapFile(userId, "cvUrl", uploaded, { cvFileName: cleanFileName(originalName) });
  return getProfile(userId);
}

function removeCv(userId) {
  return removeFile(userId, "cvUrl", { cvFileName: null });
}

module.exports = { setPhoto, removePhoto, setCv, removeCv };