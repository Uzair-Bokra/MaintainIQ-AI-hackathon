import { NavLink, useNavigate } from "react-router-dom";
import { LayoutDashboard, Boxes, Wrench, LogOut, ScanLine } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const navItemBase =
  "flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors";

export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="min-h-screen flex bg-surface">
      <aside className="w-64 shrink-0 bg-ink text-white flex flex-col">
        <div className="px-6 py-6 border-b border-ink-border">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-amber flex items-center justify-center">
              <ScanLine size={18} className="text-ink" strokeWidth={2.5} />
            </div>
            <div>
              <p className="font-display font-bold text-lg leading-none tracking-tight">MaintainIQ</p>
              <p className="text-[11px] text-muted mt-0.5">Asset Intelligence</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `${navItemBase} ${isActive ? "bg-amber text-ink" : "text-white/80 hover:bg-white/5"}`
            }
          >
            <LayoutDashboard size={18} />
            Dashboard
          </NavLink>
          <NavLink
            to="/assets"
            className={({ isActive }) =>
              `${navItemBase} ${isActive ? "bg-amber text-ink" : "text-white/80 hover:bg-white/5"}`
            }
          >
            <Boxes size={18} />
            Assets
          </NavLink>
          <NavLink
            to="/issues"
            className={({ isActive }) =>
              `${navItemBase} ${isActive ? "bg-amber text-ink" : "text-white/80 hover:bg-white/5"}`
            }
          >
            <Wrench size={18} />
            Issues
          </NavLink>
        </nav>

        <div className="px-4 py-4 border-t border-ink-border">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center font-display font-semibold text-sm">
              {user?.name?.[0]?.toUpperCase() || "U"}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{user?.name}</p>
              <p className="text-[11px] text-muted capitalize">{user?.role}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="focus-ring w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/70 hover:bg-white/5 hover:text-white transition-colors"
          >
            <LogOut size={16} />
            Log out
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 overflow-y-auto">
        <div className="max-w-6xl mx-auto px-8 py-8">{children}</div>
      </main>
    </div>
  );
}
