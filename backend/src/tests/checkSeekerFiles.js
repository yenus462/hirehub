
// Checks profile photo and CV uploads. The server must be running (npm start).
// If Cloudinary is configured in .env, it uploads real files and removes them afterwards.
// Usage: npm run check:seekerfiles

const env = require("../config/env");
const prisma = require("../config/prisma");
const storage = require("../services/storageService");
const { cleanFileName } = require("../utils/fileName");
const { createRunner, call, uploadFile, makePng } = require("./helpers");

const MB = 1024 * 1024;
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

async function run() {
  const { check, finish } = createRunner();
  const id = Date.now();
  const suffix = "-" + id + "@example.com";
  const password = "Test1234pass";

  const png = makePng();

  const pdf = Buffer.from(
    "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n"
  );

  const text = Buffer.from("This is only text pretending to be a file.");

  // ---------- File name cleaning (no server needed) ----------

  check(
    "a normal name keeps its words and ends in .pdf",
    cleanFileName("Abel CV.pdf") === "Abel CV.pdf"
  );

  check(
    "folders are removed and the extension becomes .pdf",
    cleanFileName("../../secret.txt") === "secret.pdf"
  );

  check(
    "a Windows path keeps only the file name",
    cleanFileName("C:\\Users\\me\\cv.pdf") === "cv.pdf"
  );

  check(
    "unsafe characters are removed",
    cleanFileName("evil<script>.pdf") === "evilscript.pdf"
  );

  check(
    "an empty name becomes CV.pdf",
    cleanFileName("") === "CV.pdf" &&
      cleanFileName(undefined) === "CV.pdf"
  );

  check(
    "leading dots are removed",
    cleanFileName(".hidden.pdf") === "hidden.pdf"
  );

  check(
    "a very long name is shortened",
    cleanFileName("a".repeat(200) + ".pdf").length <= 80 &&
      cleanFileName("a".repeat(200) + ".pdf").endsWith(".pdf")
  );

  check(
    "garbled UTF-8 (read as latin1) is repaired",
    cleanFileName(
      Buffer.from("Ábel CV.pdf", "utf8").toString("latin1")
    ) === "Ábel CV.pdf"
  );

  check(
    "a real accented name is kept",
    cleanFileName("Café.pdf") === "Café.pdf"
  );

  check(
    "Amharic letters are kept",
    cleanFileName("ሰላም.pdf") === "ሰላም.pdf"
  );

  try {
    // ---------- Register test users ----------

    const register = (name, role) =>
      call("POST", "/api/auth/register", {
        name,
        email: name.toLowerCase().replace(/ /g, "") + suffix,
        password,
        role,
      });

    const A = (await register("File Seeker A", "SEEKER")).data.token;
    const R = (await register("File Recruiter", "RECRUITER")).data.token;

    const photoPath = "/api/seeker/photo";
    const cvPath = "/api/seeker/cv";

    // Explicitly distinguish an omitted token from the default seeker token.
    const sendPhoto = (extra, token = A) =>
      uploadFile(photoPath, token, {
        field: "photo",
        ...extra,
      });

    const sendCv = (extra, token = A) =>
      uploadFile(cvPath, token, {
        field: "cv",
        ...extra,
      });

    const getProfile = async () =>
      (await call("GET", "/api/seeker/profile", undefined, A)).data.profile;

    // ---------- Access ----------

    check(
      "a photo without a token returns 401",
      (
        await sendPhoto(
          {
            bytes: png,
            filename: "me.png",
            type: "image/png",
          },
          null
        )
      ).status === 401
    );

    check(
      "a CV without a token returns 401",
      (
        await sendCv(
          {
            bytes: pdf,
            filename: "cv.pdf",
            type: "application/pdf",
          },
          null
        )
      ).status === 401
    );

    check(
      "a recruiter cannot upload a photo (403)",
      (
        await sendPhoto(
          {
            bytes: png,
            filename: "me.png",
            type: "image/png",
          },
          R
        )
      ).status === 403
    );

    check(
      "a recruiter cannot upload a CV (403)",
      (
        await sendCv(
          {
            bytes: pdf,
            filename: "cv.pdf",
            type: "application/pdf",
          },
          R
        )
      ).status === 403
    );

    check(
      "removing a photo without a token returns 401",
      (await call("DELETE", photoPath)).status === 401
    );

    check(
      "a recruiter cannot remove a CV (403)",
      (await call("DELETE", cvPath, undefined, R)).status === 403
    );

    // ---------- Refused files (these never reach storage) ----------

    check(
      "a request with no photo returns 400",
      (await sendPhoto({})).status === 400
    );

    check(
      "a photo in the wrong form field returns 400",
      (
        await uploadFile(photoPath, A, {
          field: "file",
          bytes: png,
          filename: "me.png",
          type: "image/png",
        })
      ).status === 400
    );

    check(
      "a text file pretending to be a PNG is refused (400)",
      (
        await sendPhoto({
          bytes: text,
          filename: "fake.png",
          type: "image/png",
        })
      ).status === 400
    );

    check(
      "a PDF sent as a photo is refused (400)",
      (
        await sendPhoto({
          bytes: pdf,
          filename: "a.pdf",
          type: "application/pdf",
        })
      ).status === 400
    );

    check(
      "a PNG sent as a CV is refused (400)",
      (
        await sendCv({
          bytes: png,
          filename: "a.png",
          type: "image/png",
        })
      ).status === 400
    );

    check(
      "a text file pretending to be a PDF is refused (400)",
      (
        await sendCv({
          bytes: text,
          filename: "fake.pdf",
          type: "application/pdf",
        })
      ).status === 400
    );

    check(
      "a photo above 2 MB is refused (413)",
      (
        await sendPhoto({
          bytes: Buffer.concat([
            PNG_SIGNATURE,
            Buffer.alloc(2 * MB + 16),
          ]),
          filename: "big.png",
          type: "image/png",
        })
      ).status === 413
    );

    check(
      "a CV above 5 MB is refused (413)",
      (
        await sendCv({
          bytes: Buffer.concat([
            Buffer.from("%PDF-1.4\n"),
            Buffer.alloc(5 * MB + 16),
          ]),
          filename: "big.pdf",
          type: "application/pdf",
        })
      ).status === 413
    );

    const untouched = await getProfile();

    check(
      "refused files changed nothing on the profile",
      untouched.photoUrl === null &&
        untouched.cvUrl === null &&
        untouched.cvFileName === null
    );

    // ---------- Removing nothing ----------

    check(
      "removing a photo that does not exist is harmless (200)",
      (await call("DELETE", photoPath, undefined, A)).status === 200
    );

    check(
      "removing a CV that does not exist is harmless (200)",
      (await call("DELETE", cvPath, undefined, A)).status === 200
    );

    // ---------- Real storage ----------

    if (env.cloudinary.configured) {
      const up1 = await sendPhoto({
        bytes: png,
        filename: "me.png",
        type: "image/png",
      });

      const url1 =
        up1.data && up1.data.profile && up1.data.profile.photoUrl;

      check(
        "uploading a photo returns 200 with an address",
        up1.status === 200 &&
          typeof url1 === "string" &&
          url1.startsWith(
            "https://res.cloudinary.com/" +
              env.cloudinary.cloudName +
              "/image/upload/"
          ),
        "got " + up1.status + " " + (up1.text || "").slice(0, 150)
      );

      check(
        "the photo adds 15 points to the completeness score",
        up1.data.profile.completeness.percent === 15
      );

      if (url1) {
        const opened = await fetch(url1);

        check(
          "the uploaded photo can be opened from its address",
          opened.status === 200 &&
            (opened.headers.get("content-type") || "").startsWith("image/"),
          "got " + opened.status
        );
      }

      const up2 = await sendPhoto({
        bytes: png,
        filename: "me2.png",
        type: "image/png",
      });

      const url2 =
        up2.data && up2.data.profile && up2.data.profile.photoUrl;

      check(
        "replacing the photo gives a new address",
        up2.status === 200 && url2 && url2 !== url1
      );

      check(
        "the profile shows the new photo",
        (await getProfile()).photoUrl === url2
      );

      // Four simultaneous uploads.
      const race = await Promise.all(
        Array.from({ length: 4 }, (_, i) =>
          sendPhoto({
            bytes: png,
            filename: "race" + i + ".png",
            type: "image/png",
          })
        )
      );

      const statuses = race.map((r) => r.status);

      check(
        "4 simultaneous photo uploads: every answer is 200 or 409, at least one is 200",
        statuses.every((s) => s === 200 || s === 409) &&
          statuses.includes(200),
        statuses.join(",")
      );

      const afterRace = await getProfile();

      check(
        "after the race the profile has exactly one photo address",
        typeof afterRace.photoUrl === "string" &&
          afterRace.photoUrl.startsWith("https://res.cloudinary.com/")
      );

      const removedPhoto = await call("DELETE", photoPath, undefined, A);

      check(
        "removing the photo returns 200 and clears the address",
        removedPhoto.status === 200 &&
          removedPhoto.data.profile.photoUrl === null
      );

      const cv1 = await sendCv({
        bytes: pdf,
        filename: "Abel CV.pdf",
        type: "application/pdf",
      });

      const cvUrl1 =
        cv1.data && cv1.data.profile && cv1.data.profile.cvUrl;

      check(
        "uploading a CV returns 200 with a raw file address",
        cv1.status === 200 &&
          typeof cvUrl1 === "string" &&
          cvUrl1.includes("/raw/upload/"),
        "got " + cv1.status + " " + (cv1.text || "").slice(0, 150)
      );

      check(
        "the CV file name is kept, cleaned",
        cv1.data.profile.cvFileName === "Abel CV.pdf",
        String(cv1.data.profile.cvFileName)
      );

      check(
        "the CV adds 20 points to the completeness score",
        cv1.data.profile.completeness.percent === 20
      );

      const cv2 = await sendCv({
        bytes: pdf,
        filename: "Résumé 2024.pdf",
        type: "application/pdf",
      });

      check(
        "replacing the CV works and keeps an accented name",
        cv2.status === 200 &&
          cv2.data.profile.cvUrl !== cvUrl1 &&
          cv2.data.profile.cvFileName === "Résumé 2024.pdf",
        String(cv2.data.profile.cvFileName)
      );

      const cvOpened = await fetch(cv2.data.profile.cvUrl);

      if (cvOpened.status !== 200) {
        console.log(
          "NOTE  The CV address answered " +
            cvOpened.status +
            ". In Cloudinary, Settings, Security, allow PDF and ZIP delivery."
        );
      }

      const removedCv = await call("DELETE", cvPath, undefined, A);

      check(
        "removing the CV clears the address and the file name",
        removedCv.status === 200 &&
          removedCv.data.profile.cvUrl === null &&
          removedCv.data.profile.cvFileName === null
      );
    } else {
      const noStorage = await sendPhoto({
        bytes: png,
        filename: "me.png",
        type: "image/png",
      });

      check(
        "without Cloudinary settings a valid photo returns 503",
        noStorage.status === 503,
        "got " + noStorage.status
      );

      const noStorageCv = await sendCv({
        bytes: pdf,
        filename: "cv.pdf",
        type: "application/pdf",
      });

      check(
        "without Cloudinary settings a valid CV returns 503",
        noStorageCv.status === 503,
        "got " + noStorageCv.status
      );

      const afterFailure = await getProfile();

      check(
        "a failed upload leaves the profile unchanged",
        afterFailure.photoUrl === null &&
          afterFailure.cvUrl === null
      );

      console.log(
        "NOTE  Cloudinary is not configured, so real uploads were skipped."
      );
    }
  } finally {
    // Delete any file still stored for the test users,
    // then delete the test users themselves.

    const profiles = await prisma.seekerProfile.findMany({
      where: {
        user: {
          email: {
            endsWith: suffix,
          },
        },
      },
      select: {
        photoUrl: true,
        cvUrl: true,
      },
    });

    for (const profile of profiles) {
      if (profile.photoUrl) {
        await storage.deleteByUrl(profile.photoUrl);
      }

      if (profile.cvUrl) {
        await storage.deleteByUrl(profile.cvUrl);
      }
    }

    await prisma.user.deleteMany({
      where: {
        email: {
          endsWith: suffix,
        },
      },
    });
  }

  return finish();
}

run()
  .catch((error) => {
    console.error(
      "Could not run the checks. Is the server running (npm start)? ",
      error.message
    );

    return 1;
  })
  .then(async (code) => {
    await prisma.$disconnect();
    process.exit(code);
  });
