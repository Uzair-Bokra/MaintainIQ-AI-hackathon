import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ScanLine } from "lucide-react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/auth/login", { email, password });
      login(res.data.token, res.data.user);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-ink flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 justify-center mb-8">
          <div className="w-9 h-9 rounded bg-amber flex items-center justify-center">
            <ScanLine size={20} className="text-ink" strokeWidth={2.5} />
          </div>
          <p className="font-display font-bold text-xl text-white tracking-tight">MaintainIQ</p>
        </div>

        <div className="bg-ink-panel border border-ink-border rounded-2xl p-8">
          <h1 className="font-display font-semibold text-lg text-white mb-1">Sign in</h1>
          <p className="text-sm text-muted mb-6">Internal access for admins and technicians</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-muted mb-1.5">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="focus-ring w-full bg-ink border border-ink-border rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-muted/60"
                placeholder="you@company.com"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted mb-1.5">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="focus-ring w-full bg-ink border border-ink-border rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-muted/60"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <p className="text-sm text-danger bg-danger/10 border border-danger/20 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="focus-ring w-full bg-amber text-ink font-semibold text-sm rounded-lg py-2.5 hover:bg-amber-dark hover:text-white transition-colors disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-muted mt-5">
          New here? <Link to="/register" className="text-amber font-medium">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
