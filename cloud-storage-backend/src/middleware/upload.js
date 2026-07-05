const multer = require("multer");

// Store file in memory temporarily, then stream it to S3.
// Limit: 100 MB per file (adjust as needed).
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 },
});

module.exports = upload;
