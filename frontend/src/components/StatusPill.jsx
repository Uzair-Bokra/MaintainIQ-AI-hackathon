const ASSET_COLORS = {
  Operational: "bg-ok/15 text-ok",
  "Issue Reported": "bg-amber/20 text-amber-dark",
  "Under Inspection": "bg-amber/20 text-amber-dark",
  "Under Maintenance": "bg-amber/20 text-amber-dark",
  "Out of Service": "bg-danger/15 text-danger",
  Retired: "bg-ink-border/40 text-muted",
};

const ISSUE_COLORS = {
  Reported: "bg-muted/20 text-ink",
  Assigned: "bg-amber/20 text-amber-dark",
  "Inspection Started": "bg-amber/20 text-amber-dark",
  "Maintenance In Progress": "bg-amber/20 text-amber-dark",
  "Waiting for Parts": "bg-amber/25 text-amber-dark",
  Resolved: "bg-ok/15 text-ok",
  Closed: "bg-ink-border/40 text-muted",
  Reopened: "bg-danger/15 text-danger",
};

const PRIORITY_COLORS = {
  Low: "bg-muted/20 text-ink",
  Medium: "bg-amber/20 text-amber-dark",
  High: "bg-danger/15 text-danger",
  Critical: "bg-danger text-white",
};

export default function StatusPill({ value, type = "asset" }) {
  const map = type === "issue" ? ISSUE_COLORS : type === "priority" ? PRIORITY_COLORS : ASSET_COLORS;
  const cls = map[value] || "bg-muted/20 text-ink";
  return (
    <span className={`status-pill ${cls}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {value}
    </span>
  );
}
