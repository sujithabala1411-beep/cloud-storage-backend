# Cloud Storage Backend (Google Drive clone)

Node.js + Express backend that stores files in AWS S3, with versioning
and shareable links via presigned URLs.

## Setup

```bash
npm install
cp .env.example .env
```

Edit `.env` and fill in your AWS credentials (from IAM user `cloud-user`)
and bucket name (`cloud-drive-demo`).

```bash
npm run dev    # with nodemon (auto-restart)
# or
npm start
```

Server runs on `http://localhost:5000` by default.

## Prerequisites on AWS

- S3 bucket created ✅ (`cloud-drive-demo`)
- Bucket **Versioning** enabled (Properties tab → Bucket Versioning → Enable)
  — required for `/api/files/versions/:key` to return anything.
- IAM user with `AmazonS3FullAccess` ✅
- CORS configured on the bucket ✅

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/files/upload` | Upload a file (form-data, field name `file`) |
| GET | `/api/files` | List all files for the current user |
| GET | `/api/files/download/:key` | Get a temporary download URL (5 min) |
| POST | `/api/files/share` | Get a shareable link with custom expiry |
| GET | `/api/files/versions/:key` | List all versions of a file |
| DELETE | `/api/files/:key` | Delete a file |

All requests currently identify the user via an `x-user-id` header
(defaults to `demo-user` if omitted). Replace this with real OAuth/JWT-based
user identification once login is implemented.

### Example: Upload a file (curl)

```bash
curl -X POST http://localhost:5000/api/files/upload \
  -H "x-user-id: user123" \
  -F "file=@/path/to/photo.jpg"
```

### Example: List files

```bash
curl http://localhost:5000/api/files -H "x-user-id: user123"
```

### Example: Generate a share link (valid 1 hour by default)

```bash
curl -X POST http://localhost:5000/api/files/share \
  -H "Content-Type: application/json" \
  -d '{"key": "user123/abc-123-photo.jpg", "expiresInSeconds": 3600}'
```

## Notes

- Files are namespaced per-user inside the bucket: `bucket/<userId>/<uuid>-<filename>`.
- Since a file `key` contains `/`, always URL-encode it on the frontend
  before putting it in the URL path (`encodeURIComponent(key)`).
- Never commit `.env` — it's already in `.gitignore`.
- Next step: add OAuth 2.0 login so `x-user-id` is replaced by a real
  authenticated user ID from the JWT/session.
