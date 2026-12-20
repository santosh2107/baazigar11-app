import { NavLink } from "react-router-dom";
import "./Sidebar.css";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: "📊", end: true },
  { to: "/users", label: "User Management", icon: "👤" },
  { to: "/roles", label: "Role Management", icon: "🛡️" },
  { to: "/matches", label: "Match Management", icon: "🏏" },
  { to: "/fantasy-contests", label: "Fantasy Contests", icon: "🏆" },
  { to: "/predictions", label: "Predictions", icon: "🔮" },
  { to: "/rewards", label: "Rewards", icon: "🎁" },
  { to: "/notifications", label: "Notifications", icon: "🔔" },
  { to: "/reports", label: "Reports", icon: "📈" },
  { to: "/settings", label: "Settings", icon: "⚙️" },
  { to: "/audit-logs", label: "Audit Logs", icon: "📜" },
];

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span className="sidebar-brand-icon">🏏</span>
        <span>Baazigar11</span>
      </div>
      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `sidebar-link ${isActive ? "sidebar-link-active" : ""}`}
          >
            <span className="sidebar-link-icon">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
