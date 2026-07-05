const express = require("express");
const cors = require("cors");
const passport = require("./config/passport");
require("dotenv").config();

const filesRouter = require("./routes/files");
const authRouter = require("./routes/auth");

const app = express();

// Permissive CORS for local development/testing (any origin, including
// file:// test pages). Lock this down to your real frontend URL in production.
app.use(cors());
app.use(express.json());
app.use(passport.initialize());
app.use(express.static(require("path").join(__dirname, "..", "public")));

// Health check
app.get("/", (req, res) => {
  res.json({ status: "Cloud storage backend is running" });
});

app.use("/auth", authRouter);
app.use("/api/files", filesRouter);

// Basic error handler (e.g. Multer file-size errors)
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || "Something went wrong" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
