import { useCallback, useEffect, useState } from "react";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { ErrorBox } from "../components/ui/ErrorBox";
import { Loader } from "../components/ui/Loader";
import { apiErrors } from "../lib/matches";
import { dashboardApi, type Dashboard as DashboardNumbers } from "../lib/users";
import "./Dashboard.css";

const count = (n: number) => n.toLocaleString();

function syncNote(numbers: DashboardNumbers) {
  if (!numbers.lastSyncAtUtc) return { value: "Never", note: "Matches are entered by hand for now" };
  const at = new Date(numbers.lastSyncAtUtc).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
  return { value: at, note: numbers.lastSyncSucceeded ? "Worked" : "Failed" };
}

export default function Dashboard() {
  const [numbers, setNumbers] = useState<DashboardNumbers | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNumbers = useCallback(() => {
    dashboardApi
      .get()
      .then((fresh) => {
        setNumbers(fresh);
        setErrors([]);
      })
      .catch((error) => setErrors(apiErrors(error)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(fetchNumbers, [fetchNumbers]);

  const refresh = () => {
    setLoading(true);
    fetchNumbers();
  };

  const tiles = numbers && [
    { label: "Players", value: count(numbers.players), note: `${count(numbers.newPlayersToday)} joined today` },
    { label: "Blocked players", value: count(numbers.blockedPlayers), note: "Hidden from leaderboards" },
    { label: "Today's matches", value: count(numbers.matchesToday), note: "Starting today, not cancelled" },
    { label: "Live now", value: count(numbers.liveMatches), note: "Matches being played, from any day" },
    { label: "Teams created", value: count(numbers.teamsCreated), note: "All matches" },
    { label: "Predictions made", value: count(numbers.predictionsMade), note: "Winner and toss answers" },
    { label: "Last data sync", ...syncNote(numbers), failed: numbers.lastSyncSucceeded === false },
  ];

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <h2 className="dashboard-title">Overview</h2>
        <Button variant="secondary" loading={loading && numbers !== null} onClick={refresh}>
          Refresh
        </Button>
      </div>
      <ErrorBox errors={errors} />
      {tiles ? (
        <div className="dashboard-stats">
          {tiles.map((tile) => (
            <Card key={tile.label} className="dashboard-stat-card">
              <div className={`dashboard-stat-value ${tile.label === "Last data sync" ? "dashboard-stat-small" : ""}`}>
                {tile.value}
              </div>
              <div className="dashboard-stat-label">{tile.label}</div>
              <div className={`dashboard-stat-note ${"failed" in tile && tile.failed ? "dashboard-stat-failed" : ""}`}>
                {tile.note}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        loading && <Loader />
      )}
    </div>
  );
}
