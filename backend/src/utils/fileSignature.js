// Checks the real file bytes, not only the extension. Deletes the file when it is not genuine.
const fs = require("fs");
const path = require("path");
const ApiError = require("./ApiError");

const SIGNATURES = { ".pdf": "25504446", ".png": "89504e47", ".jpg": "ffd8ff", ".jpeg": "ffd8ff" };

function assertRealFile(file) {
  const head = fs.readFileSync(file.path).subarray(0, 4).toString("hex");
  const expected = SIGNATURES[path.extname(file.originalname).toLowerCase()];
  if (expected && head.startsWith(expected)) return;
  fs.unlink(file.path, () => {});
  throw ApiError.badRequest("The file is damaged or is not a real PDF / JPG / PNG", "INVALID_FILE_TYPE");
}

module.exports = { assertRealFile };
