import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CancelMatchModal } from "../components/matches/CancelMatchModal";
import { MatchForm } from "../components/matches/MatchForm";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { DataTable, type DataTableColumn } from "../components/ui/DataTable";
import { ErrorBox } from "../components/ui/ErrorBox";
import { Modal } from "../components/ui/Modal";
import {
  apiErrors, matchApi, statusLabel, statusTone, useCanEditMatches, type AdminMatch, type Team,
} from "../lib/matches";

export default function Matches() {
  const navigate = useNavigate();
  const canEdit = useCanEditMatches();
  const [matches, setMatches] = useState<AdminMatch[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [cancelling, setCancelling] = useState<AdminMatch | null>(null);

  useEffect(() => {
    Promise.all([matchApi.list(), matchApi.teams()])
      .then(([matchList, teamList]) => {
        setMatches(matchList);
        setTeams(teamList);
      })
      .catch((error) => setErrors(apiErrors(error)))
      .finally(() => setLoading(false));
  }, []);

  const columns: DataTableColumn<AdminMatch>[] = [
    { key: "title", header: "Match", render: (row) => <Link to={`/matches/${row.id}`}>{row.title}</Link> },
    { key: "format", header: "Format" },
    { key: "status", header: "Status", render: (row) => <Badge tone={statusTone(row.status)}>{statusLabel(row)}</Badge> },
    {
      key: "startTimeUtc",
      header: "Start time",
      render: (row) => new Date(row.startTimeUtc).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }),
    },
    { key: "venue", header: "Venue" },
    {
      key: "players",
      header: "Players",
      render: (row) => (
        <span className={row.squadsReady ? "" : "match-note"}>
          {row.teamAPlayers} + {row.teamBPlayers}
          {!row.squadsReady && ", not ready"}
        </span>
      ),
    },
    { key: "userTeams", header: "User teams" },
    {
      key: "actions",
      header: "",
      render: (row) =>
        canEdit &&
        (row.status === "Upcoming" || row.status === "Live") && (
          <div className="match-actions">
            <Button variant="ghost" aria-label={`Cancel ${row.title}`} onClick={() => setCancelling(row)}>
              Cancel
            </Button>
          </div>
        ),
    },
  ];

  return (
    <Card title="Match Management" action={canEdit && <Button onClick={() => setAdding(true)}>Add match</Button>}>
      <div className="match-page">
        <ErrorBox errors={errors} />
        <DataTable
          columns={columns}
          rows={matches}
          loading={loading}
          searchPlaceholder="Search team, venue or status…"
          searchKeys={["title", "venue", "status", "format"]}
          emptyLabel="No matches yet."
        />
      </div>

      <Modal title="Add match" open={adding} onClose={() => setAdding(false)}>
        <MatchForm
          teams={teams}
          submitLabel="Save match"
          onSubmit={async (input) => {
            const match = await matchApi.create(input);
            navigate(`/matches/${match.id}`);
          }}
        />
      </Modal>

      {cancelling && (
        <CancelMatchModal
          match={cancelling}
          onClose={() => setCancelling(null)}
          onCancelled={(updated) => {
            setMatches((list) => list.map((m) => (m.id === updated.id ? updated : m)));
            setCancelling(null);
          }}
        />
      )}
    </Card>
  );
}
