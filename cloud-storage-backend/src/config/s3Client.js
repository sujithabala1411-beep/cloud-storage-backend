const { S3Client } = require("@aws-sdk/client-s3");
require("dotenv").config();

// Central S3 client — reused across all routes
const s3Client = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const BUCKET_NAME = process.env.S3_BUCKET_NAME;

module.exports = { s3Client, BUCKET_NAME };
