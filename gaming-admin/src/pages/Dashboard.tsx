import { Card } from "../components/ui/Card";
import "./Dashboard.css";

// MOCK DATA — Sprint 1 placeholder. Replace with real aggregate endpoints
// (e.g. GET /api/admin/dashboard-summary) once the gaming modules exist.
const STATS = [
  { label: "Registered Players", value: "1,284", tone: "primary" },
  { label: "Active Fantasy Contests", value: "0", tone: "warning" },
  { label: "Live Predictions", value: "0", tone: "warning" },
  { label: "Matches Tracked", value: "3", tone: "primary" },
];

export default function Dashboard() {
  return (
    <div className="dashboard-page">
      <h2 className="dashboard-title">Overview</h2>
      <p className="dashboard-mock-note">
        Stat values below are mock placeholders for Sprint 1 — wire up real aggregate queries in a later sprint.
      </p>

      <div className="dashboard-stats">
        {STATS.map((stat) => (
          <Card key={stat.label} className="dashboard-stat-card">
            <div className="dashboard-stat-value">{stat.value}</div>
            <div className="dashboard-stat-label">{stat.label}</div>
          </Card>
        ))}
      </div>

      <Card title="Getting started">
        <ul className="dashboard-checklist">
          <li>✅ Authentication & role-based access (SuperAdmin / GameManager / SupportExecutive / Player)</li>
          <li>✅ User management foundation</li>
          <li>✅ Match data integration layer (mock provider)</li>
          <li>⬜ Fantasy contest engine — Sprint 2</li>
          <li>⬜ Prediction engine — Sprint 2</li>
          <li>⬜ Rewards / virtual points ledger — Sprint 2</li>
        </ul>
      </Card>
    </div>
  );
}
