import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Plus, X } from "lucide-react";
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

function CreateAssetModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ name: "", category: "", location: "", condition: "Good" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/assets", form);
      onCreated(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create asset");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-ink/60 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-2xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display font-semibold text-lg">Register new asset</h2>
          <button onClick={onClose} className="focus-ring text-muted hover:text-ink">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-muted mb-1.5">Asset name</label>
            <input
              required
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              className="focus-ring w-full border border-ink/15 rounded-lg px-3.5 py-2.5 text-sm"
              placeholder="Classroom Projector 01"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-muted mb-1.5">Category</label>
              <input
                required
                value={form.category}
                onChange={(e) => update("category", e.target.value)}
                className="focus-ring w-full border border-ink/15 rounded-lg px-3.5 py-2.5 text-sm"
                placeholder="Electronics"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted mb-1.5">Condition</label>
              <select
                value={form.condition}
                onChange={(e) => update("condition", e.target.value)}
                className="focus-ring w-full border border-ink/15 rounded-lg px-3.5 py-2.5 text-sm"
              >
                <option>Excellent</option>
                <option>Good</option>
                <option>Fair</option>
                <option>Poor</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted mb-1.5">Location</label>
            <input
              required
              value={form.location}
              onChange={(e) => update("location", e.target.value)}
              className="focus-ring w-full border border-ink/15 rounded-lg px-3.5 py-2.5 text-sm"
              placeholder="Room 204"
            />
          </div>

          {error && <p className="text-sm text-danger bg-danger/10 rounded-lg px-3 py-2">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="focus-ring w-full bg-ink text-white font-medium text-sm rounded-lg py-2.5 hover:bg-ink/90 disabled:opacity-60"
          >
            {loading ? "Creating..." : "Create asset & generate QR"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function AssetsList() {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [showModal, setShowModal] = useState(false);
  const { user } = useAuth();

  function load() {
    setLoading(true);
    api
      .get("/assets", { params: { search: search || undefined, status: status || undefined } })
      .then((res) => setAssets(res.data))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status]);

  return (
    <AppLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl">Assets</h1>
          <p className="text-muted text-sm mt-1">{assets.length} registered assets</p>
        </div>
        {user?.role === "admin" && (
          <button
            onClick={() => setShowModal(true)}
            className="focus-ring bg-ink text-white text-sm font-medium rounded-lg px-4 py-2.5 flex items-center gap-1.5 hover:bg-ink/90"
          >
            <Plus size={16} /> Register asset
          </button>
        )}
      </div>

      <div className="flex items-center gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or code..."
            className="focus-ring w-full bg-white border border-ink/10 rounded-lg pl-9 pr-3 py-2.5 text-sm"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="focus-ring bg-white border border-ink/10 rounded-lg px-3 py-2.5 text-sm"
        >
          <option value="">All statuses</option>
          {ASSET_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-ink/10 rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-ink/10 text-left text-xs text-muted uppercase tracking-wide">
              <th className="px-5 py-3 font-medium">Asset code</th>
              <th className="px-5 py-3 font-medium">Name</th>
              <th className="px-5 py-3 font-medium">Category</th>
              <th className="px-5 py-3 font-medium">Location</th>
              <th className="px-5 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="px-5 py-8 text-center text-muted">Loading assets...</td></tr>
            ) : assets.length === 0 ? (
              <tr><td colSpan={5} className="px-5 py-8 text-center text-muted">No assets found.</td></tr>
            ) : (
              assets.map((a) => (
                <tr key={a._id} className="border-b border-ink/5 last:border-0 hover:bg-surface/60 transition-colors">
                  <td className="px-5 py-3.5">
                    <Link to={`/assets/${a._id}`} className="font-mono text-xs font-semibold text-amber-dark">
                      {a.assetCode}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5">
                    <Link to={`/assets/${a._id}`} className="font-medium hover:text-amber-dark">{a.name}</Link>
                  </td>
                  <td className="px-5 py-3.5 text-muted">{a.category}</td>
                  <td className="px-5 py-3.5 text-muted">{a.location}</td>
                  <td className="px-5 py-3.5"><StatusPill value={a.status} type="asset" /></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <CreateAssetModal
          onClose={() => setShowModal(false)}
          onCreated={() => {
            setShowModal(false);
            load();
          }}
        />
      )}
    </AppLayout>
  );
}
