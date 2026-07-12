import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Download, Copy, ExternalLink, Check } from "lucide-react";
import api from "../api/client";
import AppLayout from "../components/AppLayout";
import StatusPill from "../components/StatusPill";
import { useAuth } from "../context/AuthContext";

const ASSET_STATUSES = [
  "Operational",
  "Issue Reported",
  "Under Inspection",
  "Under Maintenance",
  "Out of Service",
  "Retired",
];

export default function AssetDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [technicians, setTechnicians] = useState([]);
  const [issues, setIssues] = useState([]);
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const { user } = useAuth();

  function load() {
    api.get(`/assets/${id}`).then((res) => {
      setData(res.data);
      setForm(res.data.asset);
    });
    api.get("/issues", { params: { asset: id } }).then((res) => setIssues(res.data));
    if (user?.role === "admin") {
      api.get("/auth/technicians").then((res) => setTechnicians(res.data));
    }
  }

  useEffect(load, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSave() {
    setSaving(true);
    try {
      await api.put(`/assets/${id}`, {
        name: form.name,
        category: form.category,
        location: form.location,
        condition: form.condition,
        status: form.status,
        nextServiceDate: form.nextServiceDate ? form.nextServiceDate.slice(0, 10) : null,
        assignedTechnician: form.assignedTechnician?._id || form.assignedTechnician || null,
        notes: form.notes,
      });
      setEditing(false);
      load();
    } finally {
      setSaving(false);
    }
  }

  function copyLink() {
    navigator.clipboard.writeText(data.publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function downloadQr() {
    const link = document.createElement("a");
    link.href = data.qrDataUrl;
    link.download = `${data.asset.assetCode}-qr.png`;
    link.click();
  }

  if (!data) {
    return (
      <AppLayout>
        <p className="text-muted text-sm">Loading asset...</p>
      </AppLayout>
    );
  }

  const { asset, publicUrl, qrDataUrl } = data;

  return (
    <AppLayout>
      <Link to="/assets" className="text-sm text-muted hover:text-ink mb-4 inline-block">← Back to assets</Link>

      <div className="grid grid-cols-3 gap-6">
        {/* Left: asset info */}
        <div className="col-span-2 space-y-6">
          <div className="bg-white border border-ink/10 rounded-2xl p-6">
            <div className="flex items-start justify-between mb-5">
              <div>
                <p className="font-mono text-xs text-amber-dark font-semibold mb-1">{asset.assetCode}</p>
                <h1 className="font-display font-bold text-2xl">{asset.name}</h1>
              </div>
              <StatusPill value={asset.status} type="asset" />
            </div>

            {editing ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-muted mb-1.5">Name</label>
                    <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="focus-ring w-full border border-ink/15 rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-muted mb-1.5">Category</label>
                    <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="focus-ring w-full border border-ink/15 rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-muted mb-1.5">Location</label>
                    <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="focus-ring w-full border border-ink/15 rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-muted mb-1.5">Condition</label>
                    <select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })} className="focus-ring w-full border border-ink/15 rounded-lg px-3 py-2 text-sm">
                      <option>Excellent</option><option>Good</option><option>Fair</option><option>Poor</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-muted mb-1.5">Status</label>
                    <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="focus-ring w-full border border-ink/15 rounded-lg px-3 py-2 text-sm">
                      {ASSET_STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-muted mb-1.5">Next service date</label>
                    <input type="date" value={form.nextServiceDate ? form.nextServiceDate.slice(0, 10) : ""} onChange={(e) => setForm({ ...form, nextServiceDate: e.target.value })} className="focus-ring w-full border border-ink/15 rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-muted mb-1.5">Assigned technician</label>
                    <select
                      value={form.assignedTechnician?._id || form.assignedTechnician || ""}
                      onChange={(e) => setForm({ ...form, assignedTechnician: e.target.value })}
                      className="focus-ring w-full border border-ink/15 rounded-lg px-3 py-2 text-sm"
                    >
                      <option value="">Unassigned</option>
                      {technicians.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                    </select>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={handleSave} disabled={saving} className="focus-ring bg-ink text-white text-sm font-medium rounded-lg px-4 py-2 hover:bg-ink/90 disabled:opacity-60">
                    {saving ? "Saving..." : "Save changes"}
                  </button>
                  <button onClick={() => { setEditing(false); setForm(asset); }} className="focus-ring text-sm text-muted px-4 py-2">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <dl className="grid grid-cols-3 gap-4 text-sm mb-4">
                  <div><dt className="text-muted text-xs mb-1">Category</dt><dd className="font-medium">{asset.category}</dd></div>
                  <div><dt className="text-muted text-xs mb-1">Location</dt><dd className="font-medium">{asset.location}</dd></div>
                  <div><dt className="text-muted text-xs mb-1">Condition</dt><dd className="font-medium">{asset.condition}</dd></div>
                  <div><dt className="text-muted text-xs mb-1">Technician</dt><dd className="font-medium">{asset.assignedTechnician?.name || "Unassigned"}</dd></div>
                  <div><dt className="text-muted text-xs mb-1">Last service</dt><dd className="font-medium">{asset.lastServiceDate ? new Date(asset.lastServiceDate).toLocaleDateString() : "—"}</dd></div>
                  <div><dt className="text-muted text-xs mb-1">Next service</dt><dd className="font-medium">{asset.nextServiceDate ? new Date(asset.nextServiceDate).toLocaleDateString() : "—"}</dd></div>
                </dl>
                {user?.role === "admin" && (
                  <button onClick={() => setEditing(true)} className="focus-ring text-sm font-medium text-amber-dark hover:underline">
                    Edit asset
                  </button>
                )}
              </>
            )}
          </div>

          {/* History timeline */}
          <div className="bg-white border border-ink/10 rounded-2xl p-6">
            <h2 className="font-display font-semibold mb-4">Asset history</h2>
            <div className="space-y-0">
              {asset.history.length === 0 && <p className="text-sm text-muted">No history yet.</p>}
              {asset.history.map((h, i) => (
                <div key={i} className="flex gap-3 pb-4 last:pb-0">
                  <div className="flex flex-col items-center">
                    <div className="w-2 h-2 rounded-full bg-amber mt-1.5" />
                    {i < asset.history.length - 1 && <div className="w-px flex-1 bg-ink/10 mt-1" />}
                  </div>
                  <div className="pb-1">
                    <p className="text-sm">{h.action}</p>
                    <p className="text-xs text-muted mt-0.5">{h.actor} · {new Date(h.date).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Related issues */}
          <div className="bg-white border border-ink/10 rounded-2xl p-6">
            <h2 className="font-display font-semibold mb-4">Issues for this asset</h2>
            {issues.length === 0 ? (
              <p className="text-sm text-muted">No issues reported for this asset yet.</p>
            ) : (
              <div className="space-y-2">
                {issues.map((issue) => (
                  <Link key={issue._id} to={`/issues/${issue._id}`} className="flex items-center justify-between hover:bg-surface -mx-2 px-2 py-2 rounded-lg transition-colors">
                    <div>
                      <p className="text-sm font-medium">{issue.title}</p>
                      <p className="text-xs text-muted font-mono">{issue.issueNumber}</p>
                    </div>
                    <StatusPill value={issue.status} type="issue" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: QR / tag */}
        <div>
          <div className="bg-ink rounded-2xl p-6 text-white sticky top-8 tag-plate">
            <div className="flex items-center gap-1 mb-4">
              <span className="rivet" /><span className="rivet" />
              <p className="text-[10px] uppercase tracking-widest text-muted ml-auto">Asset tag</p>
            </div>
            <div className="bg-white rounded-xl p-4 mb-4">
              <img src={qrDataUrl} alt="Asset QR code" className="w-full rounded-lg" />
            </div>
            <p className="font-mono text-center text-lg font-semibold tracking-wider mb-1">{asset.assetCode}</p>
            <p className="text-center text-xs text-muted mb-5">{asset.name}</p>

            <div className="space-y-2">
              <button onClick={downloadQr} className="focus-ring w-full flex items-center justify-center gap-2 bg-amber text-ink text-sm font-semibold rounded-lg py-2.5 hover:bg-amber-dark hover:text-white transition-colors">
                <Download size={15} /> Download QR
              </button>
              <button onClick={copyLink} className="focus-ring w-full flex items-center justify-center gap-2 bg-white/10 text-white text-sm font-medium rounded-lg py-2.5 hover:bg-white/15 transition-colors">
                {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? "Copied" : "Copy public link"}
              </button>
              <a href={publicUrl} target="_blank" rel="noreferrer" className="focus-ring w-full flex items-center justify-center gap-2 border border-white/20 text-white text-sm font-medium rounded-lg py-2.5 hover:bg-white/5 transition-colors">
                <ExternalLink size={15} /> Open public page
              </a>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
