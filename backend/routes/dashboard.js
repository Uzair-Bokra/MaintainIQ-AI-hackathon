const express = require("express");
const Asset = require("../models/Asset");
const Issue = require("../models/Issue");
const { protect } = require("../middleware/auth");

const router = express.Router();

// GET /api/dashboard/summary
router.get("/summary", protect, async (req, res) => {
  try {
    const [totalAssets, assetsByStatus, totalIssues, issuesByStatus, criticalOpen, recentIssues] = await Promise.all([
      Asset.countDocuments(),
      Asset.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Issue.countDocuments(),
      Issue.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Issue.countDocuments({ priority: "Critical", status: { $nin: ["Resolved", "Closed"] } }),
      Issue.find().sort({ createdAt: -1 }).limit(5).populate("asset", "name assetCode"),
    ]);

    res.json({
      totalAssets,
      assetsByStatus,
      totalIssues,
      issuesByStatus,
      criticalOpen,
      recentIssues,
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to load dashboard", error: err.message });
  }
});

module.exports = router;
