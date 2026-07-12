const mongoose = require("mongoose");

const ISSUE_STATUSES = [
  "Reported",
  "Assigned",
  "Inspection Started",
  "Maintenance In Progress",
  "Waiting for Parts",
  "Resolved",
  "Closed",
  "Reopened",
];

const maintenanceNoteSchema = new mongoose.Schema(
  {
    note: { type: String, required: true },
    parts: { type: String, default: "" },
    cost: { type: Number, default: 0, min: 0 },
    by: { type: String, default: "" },
    date: { type: Date, default: Date.now },
  },
  { _id: false }
);

const issueSchema = new mongoose.Schema(
  {
    issueNumber: { type: String, required: true, unique: true },
    asset: { type: mongoose.Schema.Types.ObjectId, ref: "Asset", required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    category: { type: String, default: "General" },
    priority: { type: String, enum: ["Low", "Medium", "High", "Critical"], default: "Medium" },
    reporterName: { type: String, default: "Anonymous" },
    reporterContact: { type: String, default: "" },
    evidenceUrl: { type: String, default: "" },
    status: { type: String, enum: ISSUE_STATUSES, default: "Reported" },
    assignedTechnician: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    aiSuggestion: {
      title: String,
      category: String,
      priority: String,
      possibleCauses: [String],
      initialChecks: [String],
      recurringWarning: String,
      source: { type: String, enum: ["ai", "fallback", "none"], default: "none" },
    },
    aiFieldsEdited: { type: Boolean, default: false },
    maintenanceNotes: [maintenanceNoteSchema],
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Issue", issueSchema);
module.exports.ISSUE_STATUSES = ISSUE_STATUSES;
