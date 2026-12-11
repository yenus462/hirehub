// Small helpers shared by the API check scripts. The server must be running (npm start).
const zlib = require("zlib");
const env = require("../config/env");

const ROOT = "http://localhost:" + env.port;

// Counts passes and failures and prints one line per check
function createRunner() {
  let passed = 0;
  let failed = 0;

  return {
    check(name, condition, extra) {
      if (condition) {
        passed++;
        console.log("PASS  " + name);
      } else {
        failed++;
        console.log("FAIL  " + name + (extra ? "  -> " + extra : ""));
      }
    },
    finish() {
      console.log("\nResult: " + passed + " passed, " + failed + " failed");
      return failed === 0 ? 0 : 1;
    },
  };
}

function parse(text) {
  try {
    return JSON.parse(text);
  } catch (error) {
    return null;
  }
}

// Sends a JSON request. path starts with /api. Returns { status, data, text }.
async function call(method, path, body, token, extraHeaders = {}) {
  const headers = { ...extraHeaders };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = "Bearer " + token;

  const res = await fetch(ROOT + path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  return { status: res.status, data: parse(text), text };
}

// Sends a file as multipart/form-data (the way a browser upload works).
// With no bytes, it sends a form with no file in it.
async function uploadFile(path, token, { field = "file", bytes, filename = "file.bin", type = "application/octet-stream" } = {}) {
  const form = new FormData();
  form.append("note", "check script");
  if (bytes) form.append(field, new Blob([bytes], { type }), filename);

  const res = await fetch(ROOT + path, {
    method: "POST",
    headers: token ? { Authorization: "Bearer " + token } : {},
    body: form,
  });

  const text = await res.text();
  return { status: res.status, data: parse(text), text };
}

// ---------- A tiny real PNG picture, built in code (no files needed) ----------

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i++) {
    crc ^= buffer[i];
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBytes = Buffer.from(type, "ascii");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])));
  return Buffer.concat([length, typeBytes, data, checksum]);
}

// A valid 1 by 1 pixel PNG
function makePng() {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const header = Buffer.alloc(13);
  header.writeUInt32BE(1, 0); // width
  header.writeUInt32BE(1, 4); // height
  header[8] = 8; // bit depth
  header[9] = 2; // colour type: RGB
  const pixel = zlib.deflateSync(Buffer.from([0, 255, 0, 0])); // filter byte, then one red pixel
  return Buffer.concat([signature, pngChunk("IHDR", header), pngChunk("IDAT", pixel), pngChunk("IEND", Buffer.alloc(0))]);
}

module.exports = { ROOT, createRunner, call, uploadFile, makePng };