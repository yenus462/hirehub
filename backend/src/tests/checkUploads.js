// Checks file uploads. The server must be running (npm start).
// If Cloudinary is configured in .env, it also uploads real files and removes them afterwards.
// Usage:  npm run check:uploads

const env = require("../config/env");
const prisma = require("../config/prisma");
const storage = require("../services/storageService");
const { detectFileType } = require("../utils/fileSignature");
const { createRunner, call, uploadFile, makePng } = require("./helpers");

const MB = 1024 * 1024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

async function run() {
  const { check, finish } = createRunner();

  const png = makePng();
  const pdf = Buffer.from("%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n");
  const text = Buffer.from("This is only text pretending to be a picture.");
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(20)]);
  const webp = Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WEBP"), Buffer.alloc(8)]);

  // ---------- File type detection ----------
  check("a real PNG is recognised", detectFileType(png) === "png");
  check("a JPEG signature is recognised", detectFileType(jpeg) === "jpeg");
  check("a WebP signature is recognised", detectFileType(webp) === "webp");
  check("a PDF is recognised", detectFileType(pdf) === "pdf");
  check("plain text is not recognised as a picture", detectFileType(text) === null);
  check("a tiny buffer is not recognised", detectFileType(Buffer.from([1, 2, 3])) === null);

  // ---------- Address parsing (used for deleting files) ----------
  const image = storage.parseCloudinaryUrl("https://res.cloudinary.com/democloud/image/upload/v1712345678/hirehub/logos/abc123.png", "democloud");
  check("an image address gives its public id without the extension", image && image.resourceType === "image" && image.publicId === "hirehub/logos/abc123");
  const raw = storage.parseCloudinaryUrl("https://res.cloudinary.com/democloud/raw/upload/v1/hirehub/cvs/xyz.pdf", "democloud");
  check("a raw file address keeps the extension in its public id", raw && raw.resourceType === "raw" && raw.publicId === "hirehub/cvs/xyz.pdf");
  check("an address from another Cloudinary account is refused", storage.parseCloudinaryUrl("https://res.cloudinary.com/someoneelse/image/upload/v1/a.png", "democloud") === null);
  check("a non-Cloudinary address is refused", storage.parseCloudinaryUrl("https://example.com/a.png", "democloud") === null);
  check("a non-text value is refused", storage.parseCloudinaryUrl(null, "democloud") === null);

  // ---------- The upload routes ----------
  const login = await call("POST", "/api/auth/login", { email: "seeker@example.com", password: "Seeker1234" });
  const token = login.data && login.data.token;
  check("setup: the seeded seeker is logged in", Boolean(token), "got " + login.status);

  const image2 = "/api/_check/upload/image";
  const document = "/api/_check/upload/document";

  check("uploading without a token returns 401", (await uploadFile(image2, undefined, { bytes: png, filename: "a.png", type: "image/png" })).status === 401);
  check("a request with no file returns 400", (await uploadFile(image2, token, {})).status === 400);
  check("a file in the wrong form field returns 400", (await uploadFile(image2, token, { field: "photo", bytes: png, filename: "a.png", type: "image/png" })).status === 400);

  const fake = await uploadFile(image2, token, { bytes: text, filename: "fake.png", type: "image/png" });
  check("a text file pretending to be a PNG is refused (400)", fake.status === 400, "got " + fake.status);
  check("a PDF sent as an image is refused (400)", (await uploadFile(image2, token, { bytes: pdf, filename: "a.pdf", type: "application/pdf" })).status === 400);
  check("a PNG sent as a document is refused (400)", (await uploadFile(document, token, { bytes: png, filename: "a.png", type: "image/png" })).status === 400);

  const bigImage = Buffer.concat([PNG_SIGNATURE, Buffer.alloc(2 * MB + 16)]);
  check("an image above 2 MB is refused (413)", (await uploadFile(image2, token, { bytes: bigImage, filename: "big.png", type: "image/png" })).status === 413);
  const bigDocument = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(5 * MB + 16)]);
  check("a document above 5 MB is refused (413)", (await uploadFile(document, token, { bytes: bigDocument, filename: "big.pdf", type: "application/pdf" })).status === 413);

  // ---------- Real storage ----------
  if (env.cloudinary.configured) {
    const img = await uploadFile(image2, token, { bytes: png, filename: "pixel.png", type: "image/png" });
    check("a real image upload returns 201", img.status === 201, "got " + img.status + " " + (img.text || "").slice(0, 120));
    const imageUrl = img.data && img.data.file && img.data.file.url;
    check(
      "the image address points to our Cloudinary account",
      typeof imageUrl === "string" && imageUrl.startsWith("https://res.cloudinary.com/" + env.cloudinary.cloudName + "/image/upload/")
    );
    if (imageUrl) {
      const opened = await fetch(imageUrl);
      check("the uploaded image can be opened from its address", opened.status === 200 && (opened.headers.get("content-type") || "").startsWith("image/"), "got " + opened.status);
    }

    const doc = await uploadFile(document, token, { bytes: pdf, filename: "cv.pdf", type: "application/pdf" });
    check("a real document upload returns 201", doc.status === 201, "got " + doc.status);
    const docUrl = doc.data && doc.data.file && doc.data.file.url;
    check("the document address is a raw file address", typeof docUrl === "string" && docUrl.includes("/raw/upload/"));
    if (docUrl) {
      const opened = await fetch(docUrl);
      if (opened.status !== 200) {
        console.log("NOTE  The PDF address answered " + opened.status + ". In Cloudinary, Settings, Security, allow PDF and ZIP delivery.");
      }
    }

    if (imageUrl) check("the image was deleted from storage", (await storage.deleteByUrl(imageUrl)) === true);
    if (docUrl) check("the document was deleted from storage", (await storage.deleteByUrl(docUrl)) === true);
  } else {
    const noStorage = await uploadFile(image2, token, { bytes: png, filename: "pixel.png", type: "image/png" });
    check("without Cloudinary settings, a valid upload returns 503", noStorage.status === 503, "got " + noStorage.status);
    console.log("NOTE  Cloudinary is not configured, so real uploads were skipped. Run: node scripts/setupEnv.js");
  }

  return finish();
}

run()
  .catch((error) => {
    console.error("Could not run the checks. Is the server running (npm start)? ", error.message);
    return 1;
  })
  .then(async (code) => {
    await prisma.$disconnect();
    process.exit(code);
  });