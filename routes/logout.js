const express = require("express");
const router = express.Router();

// Logout Route
router.post("/", (req, res) => {
  if (req.session) {
    req.session.destroy((err) => {
      if (err) {
        return res
          .status(500)
          .json({
            success: false,
            message: "Logout fialed. Please try again!",
          });
      } else {
        return res.json({ success: true, message: "Successfully logged out" });
      }
    });
  } else {
    return res.json({ success: true, message: "No active session found." });
  }
});

module.exports = router;
