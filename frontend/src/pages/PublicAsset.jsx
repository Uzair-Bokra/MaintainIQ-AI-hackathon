import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { ScanLine, Sparkles, CheckCircle2, AlertTriangle } from "lucide-react";
import api from "../api/client";
import StatusPill from "../components/StatusPill";

export default function PublicAsset() {
  const { code } = useParams();
  const [asset, setAsset] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [submitted, setSubmitted] = useState(null);

  useEffect(() => {
    api
      .get(`/assets/public/${code}`)
      .then((res) => setAsset(res.data))
      .catch(() => setNotFound(true));
  }, [code]);

  if (notFound) {
    return (
      <PublicShell>
        <div className="text-center py-16">
          <AlertTriangle className="mx-auto text-danger mb-4" size={40} />
          <h1 className="font-display font-semibold text-xl mb-2">Asset not found</h1>
          <p className="text-muted text-sm">The code "{code}" doesn't match any registered asset.</p>
        </div>
      </PublicShell>
    );
  }

  if (!asset) {
    return (
      <PublicShell>
        <p className="text-center text-muted text-sm py-16">Loading asset...</p>
      </PublicShell>
    );
  }

  if (submitted) {
    return (
      <PublicShell>
        <div className="text-center py-16">
          <CheckCircle2 className="mx-auto text-ok mb-4" size={40} />
          <h1 className="font-display font-semibold text-xl mb-2">Issue reported</h1>
          <p className="text-muted text-sm mb-1">Your issue number is</p>
          <p className="font-mono text-lg font-bold text-amber-dark mb-6">{submitted}</p>
          <p className="text-sm text-muted">A team member will review and assign this shortly.</p>
        </div>
      </PublicShell>
    );
  }

  return (
    <PublicShell>
      <div className="tag-plate bg-ink rounded-2xl p-6 text-white mb-6">
        <div className="flex items-center gap-1 mb-3">
          <span className="rivet" /><span className="rivet" />
          <p className="text-[10px] uppercase tracking-widest text-muted ml-auto">{asset.assetCode}</p>
        </div>
        <h1 className="font-display font-bold text-2xl mb-1">{asset.name}</h1>
        <p className="text-sm text-muted mb-4">{asset.category} · {asset.location}</p>
        <div className="flex items-center gap-2">
          <StatusPill value={asset.status} type="asset" />
        </div>
      </div>

      {asset.status === "Retired" ? (
        <div className="text-center py-8">
          <p className="text-sm text-muted">This asset has been retired and can no longer receive issue reports.</p>
        </div>
      ) : !showForm ? (
        <>
          <div className="bg-white border border-ink/10 rounded-2xl p-5 mb-4">
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div><dt className="text-muted text-xs mb-1">Condition</dt><dd className="font-medium">{asset.condition}</dd></div>
              <div><dt className="text-muted text-xs mb-1">Last service</dt><dd className="font-medium">{asset.lastServiceDate ? new Date(asset.lastServiceDate).toLocaleDateString() : "—"}</dd></div>
              <div><dt className="text-muted text-xs mb-1">Next service</dt><dd className="font-medium">{asset.nextServiceDate ? new Date(asset.nextServiceDate).toLocaleDateString() : "—"}</dd></div>
            </dl>
          </div>

          {asset.recentActivity?.length > 0 && (
            <div className="bg-white border border-ink/10 rounded-2xl p-5 mb-4">
              <h2 className="text-sm font-semibold mb-3">Recent activity</h2>
              <ul className="space-y-1.5 text-sm text-muted">
                {asset.recentActivity.map((h, i) => (
                  <li key={i}>{h.action} <span className="text-xs">· {new Date(h.date).toLocaleDateString()}</span></li>
                ))}
              </ul>
            </div>
          )}

          <button
            onClick={() => setShowForm(true)}
            className="focus-ring w-full bg-amber text-ink font-semibold text-sm rounded-xl py-3.5 hover:bg-amber-dark hover:text-white transition-colors"
          >
            Report an issue with this asset
          </button>
        </>
      ) : (
        <ReportIssueForm assetCode={asset.assetCode} onSubmitted={setSubmitted} onCancel={() => setShowForm(false)} />
      )}
    </PublicShell>
  );
}

function PublicShell({ children }) {
  return (
    <div className="min-h-screen bg-surface flex justify-center px-4 py-8">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-2 justify-center mb-6">
          <div className="w-8 h-8 rounded bg-ink flex items-center justify-center">
            <ScanLine size={16} className="text-amber" strokeWidth={2.5} />
          </div>
          <p className="font-display font-bold text-lg tracking-tight">MaintainIQ</p>
        </div>
        {children}
      </div>
    </div>
  );
}

function ReportIssueForm({ assetCode, onSubmitted, onCancel }) {
  const [complaint, setComplaint] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [aiEdited, setAiEdited] = useState(false);
  const [form, setForm] = useState({
    title: "", category: "General", priority: "Medium",
    reporterName: "", reporterContact: "", evidenceUrl: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function runAiTriage() {
    if (!complaint.trim()) {
      setError("Describe the problem first so AI can help triage it");
      return;
    }
    setError("");
    setAiLoading(true);
    try {
      const res = await api.post("/public/ai-triage", { complaint, assetCode });
      setAiSuggestion(res.data);
      setForm((f) => ({
        ...f,
        title: res.data.title,
        category: res.data.category,
        priority: res.data.priority,
      }));
      setAiEdited(false);
    } catch (err) {
      setError("AI triage is unavailable right now — you can still fill in the details manually.");
    } finally {
      setAiLoading(false);
    }
  }

  function updateForm(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
    if (aiSuggestion) setAiEdited(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim()) {
      setError("Please provide a title, or generate one with AI triage");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const res = await api.post("/public/issues", {
        assetCode,
        title: form.title,
        description: complaint,
        category: form.category,
        priority: form.priority,
        reporterName: form.reporterName || "Anonymous",
        reporterContact: form.reporterContact,
        evidenceUrl: form.evidenceUrl,
        aiSuggestion: aiSuggestion || undefined,
        aiFieldsEdited: aiEdited,
      });
      onSubmitted(res.data.issueNumber);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit issue");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-ink/10 rounded-2xl p-5 space-y-4">
      <div>
        <label className="block text-xs font-medium text-muted mb-1.5">Describe the problem</label>
        <textarea
          required
          value={complaint}
          onChange={(e) => setComplaint(e.target.value)}
          placeholder="e.g. The projector display is flickering and sometimes does not detect HDMI"
          className="focus-ring w-full border border-ink/15 rounded-lg px-3.5 py-2.5 text-sm min-h-[90px]"
        />
        <button
          type="button"
          onClick={runAiTriage}
          disabled={aiLoading}
          className="focus-ring mt-2 flex items-center gap-1.5 text-sm font-medium text-amber-dark disabled:opacity-60"
        >
          <Sparkles size={14} /> {aiLoading ? "Analyzing..." : "Get AI triage suggestion"}
        </button>
      </div>

      {aiSuggestion && (
        <div className="bg-surface rounded-lg p-3.5 text-sm space-y-2">
          <p className="text-xs font-semibold text-muted uppercase tracking-wide">
            AI suggestion — review before submitting
          </p>
          {aiSuggestion.possibleCauses?.length > 0 && (
            <p><span className="font-medium">Possible causes: </span>{aiSuggestion.possibleCauses.join(", ")}</p>
          )}
          {aiSuggestion.initialChecks?.length > 0 && (
            <div>
              <p className="font-medium mb-0.5">Initial checks:</p>
              <ul className="list-disc list-inside space-y-0.5 text-ink/80">
                {aiSuggestion.initialChecks.map((c, i) => <li key={i}>{c}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}

      <div>
        <label className="block text-xs font-medium text-muted mb-1.5">Issue title</label>
        <input
          required
          value={form.title}
          onChange={(e) => updateForm("title", e.target.value)}
          className="focus-ring w-full border border-ink/15 rounded-lg px-3.5 py-2.5 text-sm"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-muted mb-1.5">Category</label>
          <input value={form.category} onChange={(e) => updateForm("category", e.target.value)} className="focus-ring w-full border border-ink/15 rounded-lg px-3.5 py-2.5 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-muted mb-1.5">Priority</label>
          <select value={form.priority} onChange={(e) => updateForm("priority", e.target.value)} className="focus-ring w-full border border-ink/15 rounded-lg px-3.5 py-2.5 text-sm">
            <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-muted mb-1.5">Your name (optional)</label>
        <input value={form.reporterName} onChange={(e) => setForm({ ...form, reporterName: e.target.value })} className="focus-ring w-full border border-ink/15 rounded-lg px-3.5 py-2.5 text-sm" />
      </div>

      <div>
        <label className="block text-xs font-medium text-muted mb-1.5">Evidence link (optional photo/video URL)</label>
        <input value={form.evidenceUrl} onChange={(e) => setForm({ ...form, evidenceUrl: e.target.value })} placeholder="https://..." className="focus-ring w-full border border-ink/15 rounded-lg px-3.5 py-2.5 text-sm" />
      </div>

      {error && <p className="text-sm text-danger bg-danger/10 rounded-lg px-3 py-2">{error}</p>}

      <div className="flex gap-2">
        <button type="submit" disabled={submitting} className="focus-ring flex-1 bg-amber text-ink font-semibold text-sm rounded-lg py-2.5 hover:bg-amber-dark hover:text-white disabled:opacity-60">
          {submitting ? "Submitting..." : "Submit issue"}
        </button>
        <button type="button" onClick={onCancel} className="focus-ring text-sm text-muted px-4">Cancel</button>
      </div>
    </form>
  );
}
