import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CancelMatchModal } from "../components/matches/CancelMatchModal";
import { MatchForm } from "../components/matches/MatchForm";
import { SquadEditor } from "../components/matches/SquadEditor";
import { StatsEditor } from "../components/matches/StatsEditor";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { ErrorBox } from "../components/ui/ErrorBox";
import { Loader } from "../components/ui/Loader";
import {
  apiErrors, hasPassed, matchApi, setMatchStatus, statusLabel, statusTone, useCanEditMatches,
  type AdminMatch, type MatchInput, type MatchPlayer, type MatchStatus, type Team,
} from "../lib/matches";

/** The two teams in any order, so swapping sides isn't treated as new teams. */
const teamsKey = (match: AdminMatch) => [match.teamA.id, match.teamB.id].sort((a, b) => a - b).join("-");

const fetchMatch = (matchId: string) =>
  Promise.all([matchApi.get(matchId), matchApi.players(matchId), matchApi.teams()]);

export default function MatchEditor() {
  const { matchId = "" } = useParams();
  // A new key per match, so nothing typed for one match can end up in another.
  return <Editor key={matchId} matchId={matchId} />;
}

function Editor({ matchId }: { matchId: string }) {
  const canEdit = useCanEditMatches();
  const [match, setMatch] = useState<AdminMatch | null>(null);
  const [players, setPlayers] = useState<MatchPlayer[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [formVersion, setFormVersion] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [changingStatus, setChangingStatus] = useState(false);
  const [detailsSaved, setDetailsSaved] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const show = ([loadedMatch, loadedPlayers, loadedTeams]: Awaited<ReturnType<typeof fetchMatch>>) => {
    setMatch(loadedMatch);
    setPlayers(loadedPlayers);
    setTeams(loadedTeams);
  };

  useEffect(() => {
    fetchMatch(matchId).then(show, (error) => setErrors(apiErrors(error)));
  }, [matchId]);

  if (!match) {
    return (
      <div className="match-page">
        <Link to="/matches">Back to all matches</Link>
        <Card title="Match">{errors.length > 0 ? <ErrorBox errors={errors} /> : <Loader />}</Card>
      </div>
    );
  }

  const changeStatus = async (status: MatchStatus) => {
    setErrors([]);
    setChangingStatus(true);
    try {
      setMatch(await setMatchStatus(match, status));
    } catch (error) {
      setErrors(apiErrors(error));
    } finally {
      setChangingStatus(false);
    }
  };

  const saveDetails = async (input: MatchInput) => {
    setDetailsSaved(false);
    const updated = await matchApi.update(match.id, input);
    if (teamsKey(updated) === teamsKey(match)) setMatch(updated);
    else show(await fetchMatch(matchId));
    setFormVersion((version) => version + 1);
    setDetailsSaved(true);
  };

  /** Changing players can change points and "final", so both are loaded again. */
  const reload = async () => {
    const [loadedMatch, loadedPlayers] = await Promise.all([matchApi.get(matchId), matchApi.players(matchId)]);
    setMatch(loadedMatch);
    setPlayers(loadedPlayers);
  };

  const readOnly = !canEdit || match.status === "Cancelled";
  const isOpen = match.status === "Upcoming" || match.status === "Live";
  const startsLater = !hasPassed(match.startTimeUtc);

  const hint = {
    Upcoming: match.squadsReady
      ? "Players are ready. Users can create teams and predict until the match starts."
      : "Users can predict now, and create teams once both sides have at least 11 players.",
    Live: "The match has started, so teams and predictions are locked. Enter the stats below.",
    Completed: match.isFinal
      ? "This match is finished and the points are final."
      : "The points are not final. Check the stats, then press Finalize.",
    Cancelled: "Restore the match to change it.",
  }[match.status];

  return (
    <div className="match-page">
      <Link to="/matches">Back to all matches</Link>

      <Card
        title={match.title}
        action={
          canEdit && (
            <div className="match-actions">
              {match.status === "Upcoming" && (
                <Button variant="secondary" loading={changingStatus} onClick={() => changeStatus("Live")}>
                  Mark live now
                </Button>
              )}
              {match.status === "Live" && startsLater && (
                <Button variant="secondary" loading={changingStatus} onClick={() => changeStatus("Upcoming")}>
                  Back to upcoming
                </Button>
              )}
              {isOpen && (
                <Button variant="danger" onClick={() => setCancelling(true)}>
                  Cancel match
                </Button>
              )}
              {match.status === "Cancelled" && (
                <Button loading={changingStatus} onClick={() => changeStatus("Upcoming")}>
                  Restore match
                </Button>
              )}
            </div>
          )
        }
      >
        <div className="match-page">
          <div className="match-facts">
            <Badge tone={statusTone(match.status)}>{statusLabel(match)}</Badge>
            <span>User teams: {match.userTeams}</span>
            <span>Predictions: {match.predictions}</span>
            <span className="match-note">{hint}</span>
          </div>
          <ErrorBox errors={errors} />
          <fieldset className="match-form-fieldset" disabled={readOnly}>
            <MatchForm key={formVersion} match={match} teams={teams} submitLabel="Save details" onSubmit={saveDetails} />
          </fieldset>
          {detailsSaved && <span className="match-note match-note-ok">Details saved</span>}
        </div>
      </Card>

      {(match.status === "Live" || match.status === "Completed") && (
        <StatsEditor
          match={match}
          players={players}
          readOnly={readOnly}
          onSaved={async (updated) => {
            setPlayers(updated);
            setMatch(await matchApi.get(matchId));
          }}
          onFinalized={setMatch}
        />
      )}

      <SquadEditor
        key={teamsKey(match)}
        match={match}
        players={players}
        readOnly={readOnly}
        onSaved={() => void reload().catch(() => undefined)}
      />

      {cancelling && (
        <CancelMatchModal
          match={match}
          onClose={() => setCancelling(false)}
          onCancelled={(updated) => {
            setMatch(updated);
            setCancelling(false);
          }}
        />
      )}
    </div>
  );
}
