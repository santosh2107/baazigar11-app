import { useState } from "react";
import { apiErrors, matchApi, type AdminMatch, type MatchPlayer, type PlayerStats, type Team } from "../../lib/matches";
import { useUnsavedWarning } from "../../lib/useUnsavedWarning";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { ErrorBox } from "../ui/ErrorBox";
import { Select } from "../ui/Select";
import "./matches.css";

const PLAYING_SIDE = 11;
const NOT_ENTERED = "Not entered yet";

const NUMBERS = [
  { key: "runs", header: "R", label: "Runs" },
  { key: "fours", header: "4s", label: "Fours" },
  { key: "sixes", header: "6s", label: "Sixes" },
  { key: "wickets", header: "W", label: "Wickets" },
  { key: "catches", header: "Ct", label: "Catches" },
  { key: "stumpings", header: "St", label: "Stumpings" },
  { key: "runOuts", header: "RO", label: "Direct run-outs" },
] as const;

const toStats = (player: MatchPlayer): PlayerStats => ({
  playerId: player.playerId,
  played: player.inPlayingXi ?? false,
  isOut: player.isOut,
  runs: player.runs,
  fours: player.fours,
  sixes: player.sixes,
  wickets: player.wickets,
  catches: player.catches,
  stumpings: player.stumpings,
  runOuts: player.runOuts,
});

/** Digits only, so a minus sign, a decimal point or the mouse wheel can't change a number by accident. */
const toNumber = (text: string) => Number(text.replace(/\D/g, "").slice(0, 3));

/** A choice between the two teams, "none" and nothing yet, and what the backend expects for it. */
function winnerChoice(match: AdminMatch, noneLabel: string, savedId: number | null, savedNone: boolean) {
  const sides = [match.teamA, match.teamB];
  return {
    options: [NOT_ENTERED, ...sides.map((team) => team.name), noneLabel],
    saved: savedNone ? noneLabel : (sides.find((team) => team.id === savedId)?.name ?? NOT_ENTERED),
    read: (choice: string) => ({
      id: sides.find((team) => team.name === choice)?.id ?? null,
      none: choice === noneLabel,
    }),
  };
}

interface StatsEditorProps {
  match: AdminMatch;
  players: MatchPlayer[];
  readOnly: boolean;
  onSaved: (players: MatchPlayer[]) => Promise<void>;
  onFinalized: (match: AdminMatch) => void;
}

/** Player stats, toss and winner. The backend works out all points when the stats are saved. */
export function StatsEditor({ match, players, readOnly, onSaved, onFinalized }: StatsEditorProps) {
  // Only what was typed is kept here, so it survives when the players are loaded again.
  const [edits, setEdits] = useState<Record<number, PlayerStats>>({});
  const [tossEdit, setTossEdit] = useState<string | null>(null);
  const [winnerEdit, setWinnerEdit] = useState<string | null>(null);
  const [busy, setBusy] = useState<"saving" | "finalizing" | null>(null);
  const [saved, setSaved] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const toss = winnerChoice(match, "No toss", match.tossWinnerId, match.noToss);
  const winner = winnerChoice(match, "No winner", match.winnerId, match.noWinner);
  const rows = players.map((player) => ({ player, stats: edits[player.playerId] ?? toStats(player) }));
  const changed = rows.filter((row) => edits[row.player.playerId]).map((row) => row.stats);
  const dirty = changed.length > 0 || tossEdit !== null || winnerEdit !== null;
  useUnsavedWarning(dirty);

  const run = async (kind: "saving" | "finalizing", action: () => Promise<void>) => {
    setErrors([]);
    setBusy(kind);
    try {
      await action();
    } catch (error) {
      setErrors(apiErrors(error));
    } finally {
      setBusy(null);
    }
  };

  const handleSave = () =>
    run("saving", async () => {
      const tossResult = toss.read(tossEdit ?? toss.saved);
      const winnerResult = winner.read(winnerEdit ?? winner.saved);
      const updated = await matchApi.saveResult(match.id, {
        players: changed,
        tossWinnerId: tossResult.id,
        noToss: tossResult.none,
        winnerId: winnerResult.id,
        noWinner: winnerResult.none,
      });
      await onSaved(updated);
      setEdits({});
      setTossEdit(null);
      setWinnerEdit(null);
      setSaved(true);
    });

  const handleFinalize = () => run("finalizing", async () => onFinalized(await matchApi.finalize(match.id)));

  const edit = (stats: PlayerStats) => {
    setEdits((current) => ({ ...current, [stats.playerId]: stats }));
    setSaved(false);
  };

  const disabled = readOnly || busy !== null;

  return (
    <Card
      title="Stats and result"
      action={
        !readOnly && (
          <div className="match-actions">
            {dirty && <span className="match-note">Changes not saved yet</span>}
            {!dirty && saved && <span className="match-note match-note-ok">Stats saved</span>}
            <Button variant="secondary" onClick={handleSave} loading={busy === "saving"} disabled={!dirty || disabled}>
              Save stats
            </Button>
            <Button
              onClick={handleFinalize}
              loading={busy === "finalizing"}
              disabled={dirty || match.isFinal || disabled}
            >
              {match.isFinal ? "Finalized" : "Finalize"}
            </Button>
          </div>
        )
      }
    >
      <div className="match-form">
        {!readOnly && (
          <span className="match-note">
            Tick Played for everyone who took part. For a Test match, add both innings together. RO is for
            direct run-outs only. Points update each time you save. Press Finalize once the match is over and checked.
            That also gives the points for predictions.
          </span>
        )}
        <ErrorBox errors={errors} />
        <div className="stats-result">
          <Select
            id="toss-winner"
            label="Toss won by"
            options={toss.options}
            disabled={disabled}
            value={tossEdit ?? toss.saved}
            onChange={(e) => setTossEdit(e.target.value)}
          />
          <Select
            id="match-winner"
            label="Match won by"
            options={winner.options}
            disabled={disabled}
            value={winnerEdit ?? winner.saved}
            onChange={(e) => setWinnerEdit(e.target.value)}
          />
        </div>
        {[match.teamA, match.teamB].map((team) => (
          <TeamStats
            key={team.id}
            team={team}
            rows={rows.filter((row) => row.player.teamId === team.id)}
            disabled={disabled}
            onEdit={edit}
          />
        ))}
      </div>
    </Card>
  );
}

interface TeamStatsProps {
  team: Team;
  rows: { player: MatchPlayer; stats: PlayerStats }[];
  disabled: boolean;
  onEdit: (stats: PlayerStats) => void;
}

function TeamStats({ team, rows, disabled, onEdit }: TeamStatsProps) {
  const playedCount = rows.filter((row) => row.stats.played).length;

  return (
    <section aria-label={`${team.name} stats`}>
      <div className="squad-title">
        <h4>{team.name}</h4>
        <span className={`match-note ${playedCount === PLAYING_SIDE ? "match-note-ok" : ""}`}>
          {playedCount === PLAYING_SIDE ? "11 played" : `${playedCount} marked as played, usually 11`}
        </span>
      </div>
      <div className="stats-scroll">
        <table className="squad-table stats-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Played</th>
              <th>Out</th>
              {NUMBERS.map(({ key, header, label }) => (
                <th key={key} title={label}>
                  {header}
                </th>
              ))}
              <th>Points</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ player, stats }) => (
              <tr key={player.playerId}>
                <td>
                  {player.name} <span className="match-note">{player.role}</span>
                </td>
                {(["played", "isOut"] as const).map((key) => (
                  <td key={key}>
                    <input
                      type="checkbox"
                      aria-label={`${player.name}: ${key === "played" ? "played" : "out"}`}
                      disabled={disabled}
                      checked={stats[key]}
                      onChange={(e) => onEdit({ ...stats, [key]: e.target.checked })}
                    />
                  </td>
                ))}
                {NUMBERS.map(({ key, label }) => (
                  <td key={key}>
                    <input
                      className="input"
                      inputMode="numeric"
                      autoComplete="off"
                      aria-label={`${player.name}: ${label}`}
                      disabled={disabled}
                      value={stats[key]}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => onEdit({ ...stats, [key]: toNumber(e.target.value) })}
                    />
                  </td>
                ))}
                <td className="stats-points">{player.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
