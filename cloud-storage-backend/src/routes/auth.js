const express = require("express");
const passport = require("../config/passport");
const { signToken, requireAuth } = require("../middleware/auth");

const router = express.Router();

// Step 1: user clicks "Sign in with Google" -> sent here -> redirected to Google
router.get(
  "/google",
  passport.authenticate("google", { scope: ["profile", "email"], session: false })
);

// Step 2: Google redirects back here after the user approves access
router.get(
  "/google/callback",
  passport.authenticate("google", { session: false, failureRedirect: "/auth/failure" }),
  (req, res) => {
    const token = signToken(req.user);
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    // Hand the JWT to the frontend via a URL fragment (never logged by servers/proxies)
    res.redirect(`${frontendUrl}/login.html#token=${token}`);
  }
);

router.get("/failure", (req, res) => {
  res.status(401).json({ error: "Google sign-in failed. Please try again." });
});

// Frontend calls this on load (with the token) to fetch the logged-in user's profile
router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
