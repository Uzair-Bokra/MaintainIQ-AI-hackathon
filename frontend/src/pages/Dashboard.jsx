import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Boxes, AlertTriangle, Wrench, CheckCircle2 } from "lucide-react";
import api from "../api/client";
import AppLayout from "../components/AppLayout";
import StatusPill from "../components/StatusPill";
import { useAuth } from "../context/AuthContext";

function Card({ icon: Icon, label, value, accent }) {
  return (
    <div className="bg-white border border-ink/10 rounded-2xl p-5">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${accent}`}>
        <Icon size={18} />
      </div>
      <p className="text-2xl font-display font-bold">{value}</p>
      <p className="text-sm text-muted mt-1">{label}</p>
    </div>
  );
}

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    api
      .get("/dashboard/summary")
      .then((res) => setSummary(res.data))
      .finally(() => setLoading(false));
  }, []);

  const resolvedCount =
    summary?.issuesByStatus.find((s) => s._id === "Resolved")?.count || 0;
  const openIssues = summary
    ? summary.totalIssues - (summary.issuesByStatus.find((s) => s._id === "Closed")?.count || 0) - resolvedCount
    : 0;

  return (
    <AppLayout>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display font-bold text-2xl">Welcome back, {user?.name?.split(" ")[0]}</h1>
          <p className="text-muted text-sm mt-1">Here's what's happening across your assets today.</p>
        </div>
        {user?.role === "admin" && (
          <Link
            to="/assets"
            className="focus-ring bg-ink text-white text-sm font-medium rounded-lg px-4 py-2.5 hover:bg-ink/90 transition-colors"
          >
            + Register asset
          </Link>
        )}
      </div>

      {loading ? (
        <p className="text-muted text-sm">Loading dashboard...</p>
      ) : (
        <>
          <div className="grid grid-cols-4 gap-4 mb-8">
            <Card icon={Boxes} label="Total assets" value={summary.totalAssets} accent="bg-ink/5 text-ink" />
            <Card icon={Wrench} label="Open issues" value={openIssues} accent="bg-amber/15 text-amber-dark" />
            <Card icon={AlertTriangle} label="Critical open" value={summary.criticalOpen} accent="bg-danger/10 text-danger" />
            <Card icon={CheckCircle2} label="Resolved issues" value={resolvedCount} accent="bg-ok/10 text-ok" />
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="bg-white border border-ink/10 rounded-2xl p-6">
              <h2 className="font-display font-semibold mb-4">Assets by status</h2>
              <div className="space-y-3">
                {summary.assetsByStatus.map((s) => (
                  <div key={s._id} className="flex items-center justify-between">
                    <StatusPill value={s._id} type="asset" />
                    <span className="font-mono text-sm">{s.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-ink/10 rounded-2xl p-6">
              <h2 className="font-display font-semibold mb-4">Recent issues</h2>
              <div className="space-y-3">
                {summary.recentIssues.length === 0 && (
                  <p className="text-sm text-muted">No issues reported yet.</p>
                )}
                {summary.recentIssues.map((issue) => (
                  <Link
                    key={issue._id}
                    to={`/issues/${issue._id}`}
                    className="flex items-center justify-between hover:bg-surface -mx-2 px-2 py-1.5 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{issue.title}</p>
                      <p className="text-xs text-muted font-mono">
                        {issue.issueNumber} · {issue.asset?.assetCode}
                      </p>
                    </div>
                    <StatusPill value={issue.status} type="issue" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </AppLayout>
  );
}
