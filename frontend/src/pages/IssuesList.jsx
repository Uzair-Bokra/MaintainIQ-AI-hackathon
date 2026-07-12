import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import AppLayout from "../components/AppLayout";
import StatusPill from "../components/StatusPill";

const ISSUE_STATUSES = [
  "Reported", "Assigned", "Inspection Started", "Maintenance In Progress",
  "Waiting for Parts", "Resolved", "Closed", "Reopened",
];

export default function IssuesList() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");

  useEffect(() => {
    setLoading(true);
    api
      .get("/issues", { params: { status: status || undefined, priority: priority || undefined } })
      .then((res) => setIssues(res.data))
      .finally(() => setLoading(false));
  }, [status, priority]);

  return (
    <AppLayout>
      <div className="mb-6">
        <h1 className="font-display font-bold text-2xl">Issues</h1>
        <p className="text-muted text-sm mt-1">{issues.length} issues</p>
      </div>

      <div className="flex items-center gap-3 mb-5">
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="focus-ring bg-white border border-ink/10 rounded-lg px-3 py-2.5 text-sm">
          <option value="">All statuses</option>
          {ISSUE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={priority} onChange={(e) => setPriority(e.target.value)} className="focus-ring bg-white border border-ink/10 rounded-lg px-3 py-2.5 text-sm">
          <option value="">All priorities</option>
          <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
        </select>
      </div>

      <div className="bg-white border border-ink/10 rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-ink/10 text-left text-xs text-muted uppercase tracking-wide">
              <th className="px-5 py-3 font-medium">Issue #</th>
              <th className="px-5 py-3 font-medium">Title</th>
              <th className="px-5 py-3 font-medium">Asset</th>
              <th className="px-5 py-3 font-medium">Priority</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Technician</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="px-5 py-8 text-center text-muted">Loading issues...</td></tr>
            ) : issues.length === 0 ? (
              <tr><td colSpan={6} className="px-5 py-8 text-center text-muted">No issues found.</td></tr>
            ) : (
              issues.map((issue) => (
                <tr key={issue._id} className="border-b border-ink/5 last:border-0 hover:bg-surface/60 transition-colors">
                  <td className="px-5 py-3.5 font-mono text-xs">{issue.issueNumber}</td>
                  <td className="px-5 py-3.5">
                    <Link to={`/issues/${issue._id}`} className="font-medium hover:text-amber-dark">{issue.title}</Link>
                  </td>
                  <td className="px-5 py-3.5 text-muted font-mono text-xs">{issue.asset?.assetCode}</td>
                  <td className="px-5 py-3.5"><StatusPill value={issue.priority} type="priority" /></td>
                  <td className="px-5 py-3.5"><StatusPill value={issue.status} type="issue" /></td>
                  <td className="px-5 py-3.5 text-muted">{issue.assignedTechnician?.name || "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </AppLayout>
  );
}
