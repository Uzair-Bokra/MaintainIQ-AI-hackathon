import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Sparkles, ImageIcon } from "lucide-react";
import api from "../api/client";
import AppLayout from "../components/AppLayout";
import StatusPill from "../components/StatusPill";
import { useAuth } from "../context/AuthContext";

const NEXT_ACTION = {
  Assigned: { label: "Start inspection", status: "Inspection Started" },
  "Inspection Started": { label: "Begin maintenance", status: "Maintenance In Progress" },
  "Waiting for Parts": { label: "Resume maintenance", status: "Maintenance In Progress" },
};

export default function IssueDetail() {
  const { id } = useParams();
  const [issue, setIssue] = useState(null);
  const [technicians, setTechnicians] = useState([]);
  const [assignTo, setAssignTo] = useState("");
  const [noteForm, setNoteForm] = useState({ note: "", parts: "", cost: "" });
  const [showResolveForm, setShowResolveForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { user } = useAuth();

  function load() {
    api.get(`/issues/${id}`).then((res) => setIssue(res.data));
    if (user?.role === "admin") api.get("/auth/technicians").then((res) => setTechnicians(res.data));
  }

  useEffect(load, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleAssign() {
    if (!assignTo) return;
    setBusy(true);
    setError("");
    try {
      await api.put(`/issues/${id}/assign`, { technicianId: assignTo });
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to assign");
    } finally {
      setBusy(false);
    }
  }

  async function transition(status, extra = {}) {
    setBusy(true);
    setError("");
    try {
      await api.put(`/issues/${id}/status`, { status, ...extra });
      setShowResolveForm(false);
      setNoteForm({ note: "", parts: "", cost: "" });
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update issue");
    } finally {
      setBusy(false);
    }
  }

  async function handleResolve(e) {
    e.preventDefault();
    if (!noteForm.note.trim()) {
      setError("A maintenance note is required to resolve an issue");
      return;
    }
    await transition("Resolved", {
      note: noteForm.note,
      parts: noteForm.parts,
      cost: noteForm.cost ? Number(noteForm.cost) : 0,
    });
  }

  async function handleClose() {
    setBusy(true);
    try {
      await api.put(`/issues/${id}/close`);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to close");
    } finally {
      setBusy(false);
    }
  }

  if (!issue) {
    return (
      <AppLayout>
        <p className="text-muted text-sm">Loading issue...</p>
      </AppLayout>
    );
  }

  const canAct = user?.role === "admin" || String(issue.assignedTechnician?._id) === String(user?.id);
  const nextAction = NEXT_ACTION[issue.status];

  return (
    <AppLayout>
      <Link to="/issues" className="text-sm text-muted hover:text-ink mb-4 inline-block">← Back to issues</Link>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          <div className="bg-white border border-ink/10 rounded-2xl p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="font-mono text-xs text-amber-dark font-semibold mb-1">{issue.issueNumber}</p>
                <h1 className="font-display font-bold text-2xl">{issue.title}</h1>
              </div>
              <div className="flex flex-col items-end gap-2">
                <StatusPill value={issue.status} type="issue" />
                <StatusPill value={issue.priority} type="priority" />
              </div>
            </div>

            <p className="text-sm text-ink/80 mb-4">{issue.description}</p>

            <dl className="grid grid-cols-3 gap-4 text-sm border-t border-ink/10 pt-4">
              <div><dt className="text-muted text-xs mb-1">Asset</dt><dd className="font-medium">
                <Link to={`/assets/${issue.asset._id}`} className="text-amber-dark hover:underline">{issue.asset.assetCode}</Link>
              </dd></div>
              <div><dt className="text-muted text-xs mb-1">Category</dt><dd className="font-medium">{issue.category}</dd></div>
              <div><dt className="text-muted text-xs mb-1">Reported by</dt><dd className="font-medium">{issue.reporterName}</dd></div>
            </dl>

            {issue.evidenceUrl && (
              <a href={issue.evidenceUrl} target="_blank" rel="noreferrer" className="mt-4 flex items-center gap-2 text-sm text-amber-dark hover:underline">
                <ImageIcon size={15} /> View submitted evidence
              </a>
            )}
          </div>

          {issue.aiSuggestion?.source && issue.aiSuggestion.source !== "none" && (
            <div className="bg-white border border-ink/10 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles size={16} className="text-amber-dark" />
                <h2 className="font-display font-semibold">AI triage suggestion</h2>
                <span className="text-[10px] uppercase tracking-wide text-muted bg-surface px-2 py-0.5 rounded-full ml-auto">
                  {issue.aiSuggestion.source === "ai" ? "AI generated" : "Rule-based fallback"}
                </span>
              </div>
              {issue.aiSuggestion.possibleCauses?.length > 0 && (
                <div className="mb-3">
                  <p className="text-xs font-medium text-muted mb-1">Possible causes</p>
                  <ul className="text-sm list-disc list-inside space-y-0.5">
                    {issue.aiSuggestion.possibleCauses.map((c, i) => <li key={i}>{c}</li>)}
                  </ul>
                </div>
              )}
              {issue.aiSuggestion.initialChecks?.length > 0 && (
                <div className="mb-3">
                  <p className="text-xs font-medium text-muted mb-1">Initial checks</p>
                  <ul className="text-sm list-disc list-inside space-y-0.5">
                    {issue.aiSuggestion.initialChecks.map((c, i) => <li key={i}>{c}</li>)}
                  </ul>
                </div>
              )}
              {issue.aiSuggestion.recurringWarning && (
                <p className="text-sm bg-danger/10 text-danger rounded-lg px-3 py-2 mt-2">{issue.aiSuggestion.recurringWarning}</p>
              )}
            </div>
          )}

          <div className="bg-white border border-ink/10 rounded-2xl p-6">
            <h2 className="font-display font-semibold mb-4">Maintenance notes</h2>
            {issue.maintenanceNotes.length === 0 ? (
              <p className="text-sm text-muted">No maintenance notes yet.</p>
            ) : (
              <div className="space-y-4">
                {issue.maintenanceNotes.map((n, i) => (
                  <div key={i} className="border-l-2 border-amber pl-3">
                    <p className="text-sm">{n.note}</p>
                    <p className="text-xs text-muted mt-1">
                      {n.by} · {new Date(n.date).toLocaleString()}
                      {n.parts && ` · Parts: ${n.parts}`}
                      {n.cost > 0 && ` · Cost: $${n.cost}`}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          {error && <p className="text-sm text-danger bg-danger/10 rounded-lg px-3 py-2">{error}</p>}

          {user?.role === "admin" && issue.status === "Reported" && (
            <div className="bg-white border border-ink/10 rounded-2xl p-5">
              <h3 className="text-sm font-semibold mb-3">Assign technician</h3>
              <select value={assignTo} onChange={(e) => setAssignTo(e.target.value)} className="focus-ring w-full border border-ink/15 rounded-lg px-3 py-2 text-sm mb-3">
                <option value="">Select technician...</option>
                {technicians.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
              </select>
              <button onClick={handleAssign} disabled={busy || !assignTo} className="focus-ring w-full bg-ink text-white text-sm font-medium rounded-lg py-2 disabled:opacity-50">
                Assign
              </button>
            </div>
          )}

          {issue.assignedTechnician && (
            <div className="bg-white border border-ink/10 rounded-2xl p-5">
              <h3 className="text-sm font-semibold mb-1">Assigned to</h3>
              <p className="text-sm text-muted">{issue.assignedTechnician.name}</p>
            </div>
          )}

          {canAct && nextAction && (
            <div className="bg-white border border-ink/10 rounded-2xl p-5">
              <button onClick={() => transition(nextAction.status)} disabled={busy} className="focus-ring w-full bg-amber text-ink font-semibold text-sm rounded-lg py-2.5 hover:bg-amber-dark hover:text-white disabled:opacity-50">
                {nextAction.label}
              </button>
              {issue.status === "Maintenance In Progress" && (
                <button onClick={() => transition("Waiting for Parts")} disabled={busy} className="focus-ring w-full mt-2 border border-ink/15 text-sm font-medium rounded-lg py-2.5 disabled:opacity-50">
                  Mark waiting for parts
                </button>
              )}
            </div>
          )}

          {canAct && issue.status === "Maintenance In Progress" && (
            <div className="bg-white border border-ink/10 rounded-2xl p-5">
              {!showResolveForm ? (
                <button onClick={() => setShowResolveForm(true)} className="focus-ring w-full bg-ok text-white font-semibold text-sm rounded-lg py-2.5">
                  Resolve issue
                </button>
              ) : (
                <form onSubmit={handleResolve} className="space-y-3">
                  <h3 className="text-sm font-semibold">Resolve issue</h3>
                  <textarea
                    required
                    placeholder="Maintenance note (required)"
                    value={noteForm.note}
                    onChange={(e) => setNoteForm({ ...noteForm, note: e.target.value })}
                    className="focus-ring w-full border border-ink/15 rounded-lg px-3 py-2 text-sm min-h-[80px]"
                  />
                  <input
                    placeholder="Parts replaced (optional)"
                    value={noteForm.parts}
                    onChange={(e) => setNoteForm({ ...noteForm, parts: e.target.value })}
                    className="focus-ring w-full border border-ink/15 rounded-lg px-3 py-2 text-sm"
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Cost (optional)"
                    value={noteForm.cost}
                    onChange={(e) => setNoteForm({ ...noteForm, cost: e.target.value })}
                    className="focus-ring w-full border border-ink/15 rounded-lg px-3 py-2 text-sm"
                  />
                  <button type="submit" disabled={busy} className="focus-ring w-full bg-ok text-white font-semibold text-sm rounded-lg py-2.5 disabled:opacity-50">
                    Confirm resolution
                  </button>
                </form>
              )}
            </div>
          )}

          {user?.role === "admin" && issue.status === "Resolved" && (
            <div className="bg-white border border-ink/10 rounded-2xl p-5">
              <button onClick={handleClose} disabled={busy} className="focus-ring w-full bg-ink text-white text-sm font-medium rounded-lg py-2.5 disabled:opacity-50">
                Close issue
              </button>
            </div>
          )}

          {user?.role === "admin" && (issue.status === "Resolved" || issue.status === "Closed") && (
            <div className="bg-white border border-ink/10 rounded-2xl p-5">
              <button onClick={() => transition("Reopened")} disabled={busy} className="focus-ring w-full border border-danger/30 text-danger text-sm font-medium rounded-lg py-2.5 disabled:opacity-50">
                Reopen issue
              </button>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
