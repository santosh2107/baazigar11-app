import { useEffect, useState } from "react";
import { apiClient } from "../lib/apiClient";
import { Badge } from "../components/ui/Badge";
import { Card } from "../components/ui/Card";
import { DataTable, type DataTableColumn } from "../components/ui/DataTable";

interface MatchRow {
  id: string;
  title: string;
  format: string;
  status: "Upcoming" | "Live" | "Completed";
  venue: string;
  startTimeUtc: string;
}

const columns: DataTableColumn<MatchRow>[] = [
  { key: "title", header: "Match" },
  { key: "format", header: "Format" },
  {
    key: "status",
    header: "Status",
    render: (row) => (
      <Badge tone={row.status === "Live" ? "danger" : row.status === "Upcoming" ? "warning" : "neutral"}>
        {row.status}
      </Badge>
    ),
  },
  { key: "venue", header: "Venue" },
  {
    key: "startTimeUtc",
    header: "Start Time",
    render: (row) => new Date(row.startTimeUtc).toLocaleString(),
  },
];

export default function Matches() {
  const [matches, setMatches] = useState<MatchRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get("/api/matches")
      .then((res) => setMatches(res.data.data))
      .catch(() => setError("Could not load matches from the backend. Showing nothing — is the API running?"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Card
      title="Match Management"
      action={<span style={{ fontSize: 12, color: "var(--color-text-muted)" }}>Source: mock cricket data provider</span>}
    >
      {error && (
        <div style={{ color: "var(--color-danger)", marginBottom: 12, fontSize: 13 }}>{error}</div>
      )}
      <DataTable columns={columns} rows={matches} loading={loading} searchKeys={["title", "venue"]} />
    </Card>
  );
}
