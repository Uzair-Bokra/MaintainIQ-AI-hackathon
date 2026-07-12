const express = require("express");
const Asset = require("../models/Asset");
const { protect, requireRole } = require("../middleware/auth");
const { generateAssetCode, getPublicAssetUrl, generateQrDataUrl } = require("../utils/helpers");

const router = express.Router();

// POST /api/assets  (admin) - create asset
router.post("/", protect, requireRole("admin"), async (req, res) => {
  try {
    const { name, category, location, condition, nextServiceDate, assignedTechnician, notes } = req.body;
    if (!name || !category || !location) {
      return res.status(400).json({ message: "name, category and location are required" });
    }

    let assetCode = (req.body.assetCode || generateAssetCode(category)).toUpperCase().trim();
    const existing = await Asset.findOne({ assetCode });
    if (existing) return res.status(400).json({ message: "Asset code already exists" });

    const asset = new Asset({
      assetCode,
      name,
      category,
      location,
      condition: condition || "Good",
      nextServiceDate: nextServiceDate || null,
      assignedTechnician: assignedTechnician || null,
      notes: notes || "",
    });
    asset.logHistory(req.user.name, "Asset registered");
    await asset.save();

    res.status(201).json(asset);
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ message: "Asset code already exists" });
    res.status(500).json({ message: "Failed to create asset", error: err.message });
  }
});

// GET /api/assets (admin/technician) - list, search, filter
router.get("/", protect, async (req, res) => {
  try {
    const { search, status, category, location, technician } = req.query;
    const query = {};
    if (status) query.status = status;
    if (category) query.category = category;
    if (location) query.location = new RegExp(location, "i");
    if (technician) query.assignedTechnician = technician;
    if (search) {
      query.$or = [
        { name: new RegExp(search, "i") },
        { assetCode: new RegExp(search, "i") },
        { category: new RegExp(search, "i") },
      ];
    }
    const assets = await Asset.find(query).populate("assignedTechnician", "name email").sort({ createdAt: -1 });
    res.json(assets);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch assets", error: err.message });
  }
});

// GET /api/assets/:id (admin/technician) - full detail incl QR
router.get("/:id", protect, async (req, res) => {
  try {
    const asset = await Asset.findById(req.params.id).populate("assignedTechnician", "name email");
    if (!asset) return res.status(404).json({ message: "Asset not found" });
    const publicUrl = await getPublicAssetUrl(asset.assetCode);
    const qrDataUrl = await generateQrDataUrl(publicUrl);
    res.json({ asset, publicUrl, qrDataUrl });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch asset", error: err.message });
  }
});

// PUT /api/assets/:id (admin) - edit asset
router.put("/:id", protect, requireRole("admin"), async (req, res) => {
  try {
    const asset = await Asset.findById(req.params.id);
    if (!asset) return res.status(404).json({ message: "Asset not found" });

    const editableFields = ["name", "category", "location", "condition", "status", "nextServiceDate", "lastServiceDate", "assignedTechnician", "notes"];
    const changes = [];
    editableFields.forEach((field) => {
      if (req.body[field] !== undefined && String(req.body[field]) !== String(asset[field] ?? "")) {
        changes.push(field);
        asset[field] = req.body[field];
      }
    });

    if (req.body.status === "Retired") {
      asset.logHistory(req.user.name, "Asset retired");
    } else if (changes.length) {
      asset.logHistory(req.user.name, `Updated: ${changes.join(", ")}`);
    }

    await asset.save();
    res.json(asset);
  } catch (err) {
    res.status(500).json({ message: "Failed to update asset", error: err.message });
  }
});

// GET /api/assets/:id/history (admin/technician)
router.get("/:id/history", protect, async (req, res) => {
  const asset = await Asset.findById(req.params.id).select("history assetCode name");
  if (!asset) return res.status(404).json({ message: "Asset not found" });
  res.json(asset.history);
});

// ---------- PUBLIC ROUTES (no auth) ----------

// GET /api/public/assets/:code - safe public asset page
router.get("/public/:code", async (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const asset = await Asset.findOne({ assetCode: code });
    if (!asset) return res.status(404).json({ message: "Asset not found" });

    // Only expose safe fields, plus recent (non-sensitive) activity
    const safeHistory = asset.history.slice(0, 5).map((h) => ({
      date: h.date,
      action: h.action,
    }));

    res.json({
      assetCode: asset.assetCode,
      name: asset.name,
      category: asset.category,
      location: asset.location,
      condition: asset.condition,
      status: asset.status,
      lastServiceDate: asset.lastServiceDate,
      nextServiceDate: asset.nextServiceDate,
      recentActivity: safeHistory,
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to load asset", error: err.message });
  }
});

module.exports = router;
