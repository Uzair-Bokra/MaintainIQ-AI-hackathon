const express = require("express");
const Asset = require("../models/Asset");
const Issue = require("../models/Issue");
const { protect, requireRole } = require("../middleware/auth");
const { generateIssueNumber } = require("../utils/helpers");
const { triageIssue } = require("../utils/aiTriage");

const router = express.Router();

// Allowed technician-driven status transitions -> resulting asset status
const STATUS_TO_ASSET_STATUS = {
  "Inspection Started": "Under Inspection",
  "Maintenance In Progress": "Under Maintenance",
  "Waiting for Parts": "Under Maintenance",
  Resolved: "Operational",
};

// ---------- PUBLIC ----------

// POST /api/public/ai-triage - AI suggests structured issue data from a complaint
router.post("/public/ai-triage", async (req, res) => {
  try {
    const { complaint, assetCode } = req.body;
    if (!complaint || !complaint.trim()) {
      return res.status(400).json({ message: "complaint text is required" });
    }
    const asset = assetCode ? await Asset.findOne({ assetCode: assetCode.toUpperCase() }) : null;

    const recentHistory = asset
      ? asset.history.slice(0, 3).map((h) => h.action).join("; ")
      : "";

    const suggestion = await triageIssue({
      complaint,
      assetName: asset?.name || "Unknown asset",
      assetCategory: asset?.category || "General",
      assetLocation: asset?.location || "Unknown",
      assetCondition: asset?.condition || "Unknown",
      recentHistory,
    });

    res.json(suggestion);
  } catch (err) {
    res.status(500).json({ message: "AI triage failed", error: err.message });
  }
});

// POST /api/public/issues - report an issue against an asset (public)
router.post("/public/issues", async (req, res) => {
  try {
    const {
      assetCode, title, description, category, priority,
      reporterName, reporterContact, evidenceUrl,
      aiSuggestion, aiFieldsEdited,
    } = req.body;

    if (!assetCode || !title || !description) {
      return res.status(400).json({ message: "assetCode, title and description are required" });
    }

    const asset = await Asset.findOne({ assetCode: assetCode.toUpperCase() });
    if (!asset) return res.status(404).json({ message: "Asset not found" });
    if (asset.status === "Retired") {
      return res.status(400).json({ message: "This asset is retired and cannot receive new issues" });
    }

    const issue = await Issue.create({
      issueNumber: generateIssueNumber(),
      asset: asset._id,
      title,
      description,
      category: category || "General",
      priority: priority || "Medium",
      reporterName: reporterName || "Anonymous",
      reporterContact: reporterContact || "",
      evidenceUrl: evidenceUrl || "",
      aiSuggestion: aiSuggestion || undefined,
      aiFieldsEdited: !!aiFieldsEdited,
    });

    asset.status = "Issue Reported";
    asset.logHistory(reporterName || "Anonymous reporter", `Issue reported: ${title}`, issue._id);
    await asset.save();

    res.status(201).json({ issueNumber: issue.issueNumber, id: issue._id });
  } catch (err) {
    res.status(500).json({ message: "Failed to report issue", error: err.message });
  }
});

// GET /api/public/issues/:issueNumber/status - reporter can check status
router.get("/public/issues/:issueNumber", async (req, res) => {
  const issue = await Issue.findOne({ issueNumber: req.params.issueNumber }).populate("asset", "name assetCode");
  if (!issue) return res.status(404).json({ message: "Issue not found" });
  res.json({
    issueNumber: issue.issueNumber,
    title: issue.title,
    status: issue.status,
    priority: issue.priority,
    asset: issue.asset,
    createdAt: issue.createdAt,
    resolvedAt: issue.resolvedAt,
  });
});

// ---------- INTERNAL (auth required) ----------

// GET /api/issues - list with filters
router.get("/", protect, async (req, res) => {
  try {
    const { status, priority, category, technician, asset, search } = req.query;
    const query = {};
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (category) query.category = category;
    if (technician) query.assignedTechnician = technician;
    if (asset) query.asset = asset;
    if (search) {
      query.$or = [
        { title: new RegExp(search, "i") },
        { issueNumber: new RegExp(search, "i") },
      ];
    }
    // Technicians only see their own assigned issues
    if (req.user.role === "technician") {
      query.assignedTechnician = req.user._id;
    }

    const issues = await Issue.find(query)
      .populate("asset", "name assetCode location")
      .populate("assignedTechnician", "name email")
      .sort({ createdAt: -1 });
    res.json(issues);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch issues", error: err.message });
  }
});

// GET /api/issues/:id
// router.get("/:id", protect, async (req, res) => {
//   const issue = await Issue.findById(req.params.id)
//     .populate("asset")
//     .populate("assignedTechnician", "name email");
//   if (!issue) return res.status(404).json({ message: "Issue not found" });
//   res.json(issue);
// });

const mongoose = require("mongoose");

router.get("/:id", protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid Issue ID",
      });
    }

    const issue = await Issue.findById(req.params.id)
      .populate("asset")
      .populate("assignedTechnician", "name email");

    if (!issue) {
      return res.status(404).json({
        message: "Issue not found",
      });
    }

    res.json(issue);
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
});





// PUT /api/issues/:id/assign (admin) - assign to a technician
router.put("/:id/assign", protect, requireRole("admin"), async (req, res) => {
  try {
    const { technicianId } = req.body;
    if (!technicianId) return res.status(400).json({ message: "technicianId is required" });

    const issue = await Issue.findById(req.params.id).populate("asset");
    if (!issue) return res.status(404).json({ message: "Issue not found" });
    if (issue.status === "Closed") return res.status(400).json({ message: "Cannot edit a closed issue" });

    issue.assignedTechnician = technicianId;
    if (issue.status === "Reported") issue.status = "Assigned";
    await issue.save();

    const asset = await Asset.findById(issue.asset._id);
    asset.logHistory(req.user.name, `Issue ${issue.issueNumber} assigned to technician`, issue._id);
    await asset.save();

    res.json(issue);
  } catch (err) {
    res.status(500).json({ message: "Failed to assign issue", error: err.message });
  }
});

// PUT /api/issues/:id/status (technician/admin) - move workflow forward
router.put("/:id/status", protect, async (req, res) => {
  try {
    const { status, note, parts, cost } = req.body;
    const issue = await Issue.findById(req.params.id).populate("asset");
    if (!issue) return res.status(404).json({ message: "Issue not found" });
    if (issue.status === "Closed" && status !== "Reopened") {
      return res.status(400).json({ message: "Closed issues must be reopened before editing" });
    }

    // Technicians may only act on issues assigned to them
    if (req.user.role === "technician") {
      if (!issue.assignedTechnician || String(issue.assignedTechnician) !== String(req.user._id)) {
        return res.status(403).json({ message: "This issue is not assigned to you" });
      }
    }

    if (!Issue.schema.path("status").enumValues.includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    if (status === "Resolved") {
      const hasNote = note || issue.maintenanceNotes.length > 0;
      if (!hasNote) {
        return res.status(400).json({ message: "A maintenance note is required before resolving an issue" });
      }
    }

    if (cost !== undefined && Number(cost) < 0) {
      return res.status(400).json({ message: "Maintenance cost cannot be negative" });
    }

    if (note) {
      issue.maintenanceNotes.push({ note, parts: parts || "", cost: cost || 0, by: req.user.name });
    }

    const previousStatus = issue.status;
    issue.status = status;
    if (status === "Resolved") issue.resolvedAt = new Date();
    if (status === "Reopened") issue.resolvedAt = null;
    await issue.save();

    const asset = await Asset.findById(issue.asset._id);
    if (STATUS_TO_ASSET_STATUS[status]) {
      asset.status = STATUS_TO_ASSET_STATUS[status];
      if (status === "Resolved") {
        asset.lastServiceDate = new Date();
      }
    }
    asset.logHistory(req.user.name, `Issue ${issue.issueNumber}: ${previousStatus} -> ${status}`, issue._id);
    await asset.save();

    res.json(issue);
  } catch (err) {
    res.status(500).json({ message: "Failed to update issue status", error: err.message });
  }
});

// PUT /api/issues/:id/close (admin/supervisor) - close a resolved issue
router.put("/:id/close", protect, requireRole("admin"), async (req, res) => {
  const issue = await Issue.findById(req.params.id).populate("asset");
  if (!issue) return res.status(404).json({ message: "Issue not found" });
  if (issue.status !== "Resolved") return res.status(400).json({ message: "Only resolved issues can be closed" });

  issue.status = "Closed";
  await issue.save();

  const asset = await Asset.findById(issue.asset._id);
  asset.logHistory(req.user.name, `Issue ${issue.issueNumber} closed`, issue._id);
  await asset.save();

  res.json(issue);
});

module.exports = router;
