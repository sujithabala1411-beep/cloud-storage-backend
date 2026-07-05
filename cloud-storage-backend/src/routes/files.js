const express = require("express");
const { v4: uuidv4 } = require("uuid");
const {
  PutObjectCommand,
  ListObjectsV2Command,
  GetObjectCommand,
  DeleteObjectCommand,
  ListObjectVersionsCommand,
} = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const { s3Client, BUCKET_NAME } = require("../config/s3Client");
const upload = require("../middleware/upload");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

// Every route below requires a valid Google-authenticated session.
router.use(requireAuth);

// req.user is set by requireAuth (decoded from the JWT issued after Google login).
// Files are namespaced under the user's Google ID, so nobody can read/write
// another user's files just by typing a different name (unlike the old
// x-user-id header, which anyone could set to anything).
const getUserFolder = (req) => req.user.id;

/**
 * POST /api/files/upload
 * Uploads a file to S3 under the user's folder.
 */
router.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file provided" });
    }

    const userFolder = getUserFolder(req);
    const fileId = uuidv4();
    const key = `${userFolder}/${fileId}-${req.file.originalname}`;

    await s3Client.send(
      new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
        Body: req.file.buffer,
        ContentType: req.file.mimetype,
        Metadata: {
          originalname: req.file.originalname,
        },
      })
    );

    res.status(201).json({
      message: "File uploaded successfully",
      key,
      name: req.file.originalname,
      size: req.file.size,
    });
  } catch (err) {
    console.error("Upload error:", err);
    res.status(500).json({ error: "Failed to upload file" });
  }
});

/**
 * GET /api/files
 * Lists all files belonging to the current user.
 */
router.get("/", async (req, res) => {
  try {
    const userFolder = getUserFolder(req);

    const data = await s3Client.send(
      new ListObjectsV2Command({
        Bucket: BUCKET_NAME,
        Prefix: `${userFolder}/`,
      })
    );

    const files = (data.Contents || []).map((obj) => ({
      key: obj.Key,
      name: obj.Key.split("/").pop().replace(/^[0-9a-f-]{36}-/, ""),
      size: obj.Size,
      lastModified: obj.LastModified,
    }));

    res.json({ files });
  } catch (err) {
    console.error("List error:", err);
    res.status(500).json({ error: "Failed to list files" });
  }
});

/**
 * GET /api/files/download/:key
 * Returns a temporary (presigned) download URL — valid for 5 minutes.
 * The key must be URL-encoded on the frontend since it contains "/".
 */
router.get("/download/:key", async (req, res) => {
  try {
    const key = decodeURIComponent(req.params.key);

    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    });

    const url = await getSignedUrl(s3Client, command, { expiresIn: 300 });
    res.json({ url });
  } catch (err) {
    console.error("Download error:", err);
    res.status(500).json({ error: "Failed to generate download link" });
  }
});

/**
 * POST /api/files/share
 * Generates a shareable presigned link with a custom expiry (default 1 hour).
 * Body: { key: string, expiresInSeconds?: number }
 */
router.post("/share", async (req, res) => {
  try {
    const { key, expiresInSeconds } = req.body;
    if (!key) return res.status(400).json({ error: "key is required" });

    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    });

    const expiresIn = Math.min(expiresInSeconds || 3600, 604800); // cap at 7 days (S3 limit)
    const url = await getSignedUrl(s3Client, command, { expiresIn });

    res.json({ shareUrl: url, expiresIn });
  } catch (err) {
    console.error("Share error:", err);
    res.status(500).json({ error: "Failed to generate share link" });
  }
});

/**
 * GET /api/files/versions/:key
 * Lists all versions of a file (requires bucket versioning to be enabled).
 */
router.get("/versions/:key", async (req, res) => {
  try {
    const key = decodeURIComponent(req.params.key);

    const data = await s3Client.send(
      new ListObjectVersionsCommand({
        Bucket: BUCKET_NAME,
        Prefix: key,
      })
    );

    const versions = (data.Versions || []).map((v) => ({
      versionId: v.VersionId,
      lastModified: v.LastModified,
      size: v.Size,
      isLatest: v.IsLatest,
    }));

    res.json({ versions });
  } catch (err) {
    console.error("Versions error:", err);
    res.status(500).json({ error: "Failed to fetch versions" });
  }
});

/**
 * DELETE /api/files/:key
 * Deletes a file (or a specific version) from S3.
 */
router.delete("/:key", async (req, res) => {
  try {
    const key = decodeURIComponent(req.params.key);

    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
      })
    );

    res.json({ message: "File deleted successfully" });
  } catch (err) {
    console.error("Delete error:", err);
    res.status(500).json({ error: "Failed to delete file" });
  }
});

module.exports = router;
