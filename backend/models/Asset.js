const mongoose = require("mongoose");

const historyEntrySchema = new mongoose.Schema(
  {
    date: { type: Date, default: Date.now },
    actor: { type: String, required: true },
    action: { type: String, required: true },
    relatedIssue: { type: mongoose.Schema.Types.ObjectId, ref: "Issue", default: null },
  },
  { _id: false }
);

const ASSET_STATUSES = [
  "Operational",
  "Issue Reported",
  "Under Inspection",
  "Under Maintenance",
  "Out of Service",
  "Retired",
];

const assetSchema = new mongoose.Schema(
  {
    assetCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    condition: { type: String, default: "Good" },
    status: { type: String, enum: ASSET_STATUSES, default: "Operational" },
    lastServiceDate: { type: Date, default: null },
    nextServiceDate: { type: Date, default: null },
    assignedTechnician: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    notes: { type: String, default: "" },
    history: [historyEntrySchema],
  },
  { timestamps: true }
);

assetSchema.methods.logHistory = function (actor, action, relatedIssue = null) {
  this.history.unshift({ date: new Date(), actor, action, relatedIssue });
};

module.exports = mongoose.model("Asset", assetSchema);
module.exports.ASSET_STATUSES = ASSET_STATUSES;
