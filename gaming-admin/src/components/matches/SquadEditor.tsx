import { useEffect, useState } from "react";
import {
  apiErrors, creditsProblem, matchApi, parseSquad, ROLES, sameName,
  type AdminMatch, type MatchPlayer, type PlayerRole, type Team,
} from "../../lib/matches";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { ErrorBox } from "../ui/ErrorBox";
import "./matches.css";

const MIN_PLAYERS = 11;

interface Row {
  key: number;
  playerId?: number;
  teamId: number;
  name: string;
  role: PlayerRole;
  credits: string;
  pickedBy: number;
}

let nextKey = 1;
const toRow = (player: MatchPlayer): Row => ({ ...player, key: nextKey++, credits: String(player.credits) });
const toCredits = (text: string) => (text.trim() === "" ? null : Number(text));

function findProblems(rows: Row[]): string[] {
  const problems = rows.flatMap((row, index) => {
    if (!row.name.trim()) return ["A player has no name. Enter it, or remove the row."];
    const twice = rows.slice(0, index).some((other) => other.teamId === row.teamId && sameName(other.name, row.name));
    const credits = creditsProblem(toCredits(row.credits));
    return [credits && `${row.name}: ${credits}`, twice && `${row.name}: listed twice in the same team`];
  });
  return [...new Set(problems.filter((problem) => typeof problem === "string"))];
}

interface SquadEditorProps {
  match: AdminMatch;
  players: MatchPlayer[];
  readOnly: boolean;
  onSaved: () => void;
}

/** Both squads of a match. Nothing is stored until Save players is pressed. */
export function SquadEditor({ match, players, readOnly, onSaved }: SquadEditorProps) {
  const [rows, setRows] = useState(() => players.map(toRow));
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const change = (next: Row[]) => {
    setRows(next);
    setDirty(true);
    setSaved(false);
  };

  const handleSave = async () => {
    const problems = findProblems(rows);
    setErrors(problems);
    if (problems.length > 0) return;

    setSaving(true);
    try {
      const result = await matchApi.savePlayers(
        match.id,
        rows.map(({ playerId, teamId, name, role, credits }) => ({
          playerId, teamId, name, role, credits: toCredits(credits),
        })),
      );
      setRows(result.map(toRow));
      setDirty(false);
      setSaved(true);
      onSaved();
    } catch (error) {
      setErrors(apiErrors(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card
      title="Players"
      action={
        !readOnly && (
          <div className="match-actions">
            {dirty && <span className="match-note">Changes not saved yet</span>}
            {saved && <span className="match-note match-note-ok">Players saved</span>}
            <Button onClick={handleSave} loading={saving} disabled={!dirty}>
              Save players
            </Button>
          </div>
        )
      }
    >
      <div className="match-form">
        <ErrorBox errors={errors} />
        <div className="squads">
          {[match.teamA, match.teamB].map((team) => (
            <TeamSquad
              key={team.id}
              team={team}
              rows={rows.filter((row) => row.teamId === team.id)}
              readOnly={readOnly || saving}
              onAdd={(added) => change([...rows, ...added])}
              onEdit={(key, values) => change(rows.map((row) => (row.key === key ? { ...row, ...values } : row)))}
              onRemove={(key) => change(rows.filter((row) => row.key !== key))}
            />
          ))}
        </div>
      </div>
    </Card>
  );
}

interface TeamSquadProps {
  team: Team;
  rows: Row[];
  readOnly: boolean;
  onAdd: (rows: Row[]) => void;
  onEdit: (key: number, values: Partial<Row>) => void;
  onRemove: (key: number) => void;
}

function TeamSquad({ team, rows, readOnly, onAdd, onEdit, onRemove }: TeamSquadProps) {
  const [text, setText] = useState("");
  const [problems, setProblems] = useState<string[]>([]);
  const ready = rows.length >= MIN_PLAYERS;

  const newRow = (values: Partial<Row>): Row => ({
    key: nextKey++, teamId: team.id, name: "", role: "BAT", credits: "8", pickedBy: 0, ...values,
  });

  const handlePaste = () => {
    const result = parseSquad(text, rows.map((row) => row.name));
    setProblems(result.problems);
    if (result.problems.length > 0) return;
    onAdd(result.players.map((p) => newRow({ name: p.name, role: p.role, credits: String(p.credits ?? 8) })));
    setText("");
  };

  return (
    <section aria-label={`${team.name} players`}>
      <div className="squad-title">
        <h4>{team.name}</h4>
        <span className={`match-note ${ready ? "match-note-ok" : ""}`}>
          {ready ? `${rows.length} players` : `${rows.length} of at least ${MIN_PLAYERS} players`}
        </span>
      </div>
      <div className="match-note">
        {ROLES.map((role) => `${role} ${rows.filter((row) => row.role === role).length}`).join(" · ")}
      </div>

      {rows.length > 0 && (
        <table className="squad-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Credits</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}>
                <td>
                  <input
                    className="input"
                    aria-label="Player name"
                    maxLength={100}
                    disabled={readOnly}
                    value={row.name}
                    onChange={(e) => onEdit(row.key, { name: e.target.value })}
                  />
                </td>
                <td>
                  <select
                    className="input"
                    aria-label={`Role of ${row.name}`}
                    disabled={readOnly}
                    value={row.role}
                    onChange={(e) => onEdit(row.key, { role: e.target.value as PlayerRole })}
                  >
                    {ROLES.map((role) => (
                      <option key={role}>{role}</option>
                    ))}
                  </select>
                </td>
                <td>
                  <input
                    className="input squad-credits"
                    aria-label={`Credits of ${row.name}`}
                    type="number"
                    min={4}
                    max={12}
                    step={0.5}
                    disabled={readOnly}
                    value={row.credits}
                    onChange={(e) => onEdit(row.key, { credits: e.target.value })}
                  />
                </td>
                <td>
                  {row.pickedBy > 0 && (
                    <span className="match-note" title="A picked player can't be removed">
                      In {row.pickedBy} {row.pickedBy === 1 ? "team" : "teams"}
                    </span>
                  )}
                  {row.pickedBy === 0 && !readOnly && (
                    <button
                      type="button"
                      className="squad-remove"
                      aria-label={`Remove ${row.name}`}
                      onClick={() => onRemove(row.key)}
                    >
                      ×
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {!readOnly && (
        <div className="squad-add">
          <Button variant="secondary" onClick={() => onAdd([newRow({})])}>
            Add one player
          </Button>
          <label className="match-note" htmlFor={`paste-${team.id}`}>
            Or paste a squad, one player per line: name, role, credits. Roles are WK, BAT, AR and BOWL. If you leave
            credits out, 8 is used.
          </label>
          <textarea
            id={`paste-${team.id}`}
            className="input"
            rows={4}
            placeholder={"Virat Kohli, BAT, 10\nJasprit Bumrah, BOWL, 9.5"}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <ErrorBox errors={problems} />
          <Button variant="secondary" disabled={!text.trim()} onClick={handlePaste}>
            Add pasted players
          </Button>
        </div>
      )}
    </section>
  );
}
