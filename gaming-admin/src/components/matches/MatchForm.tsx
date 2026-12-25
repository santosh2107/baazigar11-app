import { useState, type FormEvent } from "react";
import { apiErrors, hasPassed, toLocalInput, type AdminMatch, type MatchInput, type Team } from "../../lib/matches";
import { Button } from "../ui/Button";
import { ErrorBox } from "../ui/ErrorBox";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import "./matches.css";

const FORMATS = ["T20", "ODI", "T10", "Test"];
const TOSS_LOCK_MS = 60 * 60_000;

interface MatchFormProps {
  match?: AdminMatch;
  teams: Team[];
  submitLabel: string;
  onSubmit: (input: MatchInput) => Promise<unknown>;
}

/** The details of a match, for both adding and editing. Times are typed in this computer's time zone. */
export function MatchForm({ match, teams, submitLabel, onSubmit }: MatchFormProps) {
  const savedStart = match ? toLocalInput(match.startTimeUtc) : "";
  const [form, setForm] = useState({
    teamAName: match?.teamA.name ?? "",
    teamAShort: match?.teamA.shortName ?? "",
    teamBName: match?.teamB.name ?? "",
    teamBShort: match?.teamB.shortName ?? "",
    format: match?.format ?? "T20",
    venue: match?.venue ?? "",
    start: savedStart,
    score: match?.scoreSummary ?? "",
  });
  const [pastConfirmed, setPastConfirmed] = useState(false);
  const [reopenToss, setReopenToss] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const set = (values: Partial<typeof form>) => setForm((current) => ({ ...current, ...values }));

  /** Choosing a team we already have fills in its short name. */
  const setTeam = (side: "A" | "B", name: string) => {
    const known = teams.find((team) => team.name.toLowerCase() === name.trim().toLowerCase());
    if (side === "A") set({ teamAName: name, ...(known && { teamAShort: known.shortName }) });
    else set({ teamBName: name, ...(known && { teamBShort: known.shortName }) });
  };

  const isPast = form.start !== "" && form.start !== savedStart && hasPassed(form.start);
  const canReopenToss =
    match !== undefined && match.tossClosed && match.tossWinnerId === null && !match.noToss &&
    new Date(form.start).getTime() - TOSS_LOCK_MS > Date.now();

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isPast && !pastConfirmed) {
      setErrors(["This start time has already passed. Change it, or tick the box to go ahead."]);
      return;
    }
    setErrors([]);
    setSaving(true);
    try {
      await onSubmit({
        teamA: { name: form.teamAName, shortName: form.teamAShort },
        teamB: { name: form.teamBName, shortName: form.teamBShort },
        format: form.format,
        venue: form.venue,
        // The input has no seconds, so an untouched time is sent back exactly as it was saved.
        startTimeUtc: match && form.start === savedStart ? match.startTimeUtc : new Date(form.start).toISOString(),
        allowPastStart: isPast,
        ...(match && { scoreSummary: form.score, reopenToss: canReopenToss && reopenToss }),
      });
    } catch (error) {
      setErrors(apiErrors(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="match-form" onSubmit={handleSubmit}>
      <datalist id="known-teams">
        {teams.map((team) => (
          <option key={team.id} value={team.name} />
        ))}
      </datalist>

      {(["A", "B"] as const).map((side) => (
        <div className="match-form-row" key={side}>
          <Input
            id={`team-${side}-name`}
            label={`Team ${side}`}
            list="known-teams"
            autoComplete="off"
            required
            maxLength={100}
            value={side === "A" ? form.teamAName : form.teamBName}
            onChange={(e) => setTeam(side, e.target.value)}
          />
          <Input
            id={`team-${side}-short`}
            label="Short name"
            autoComplete="off"
            required
            maxLength={10}
            value={side === "A" ? form.teamAShort : form.teamBShort}
            onChange={(e) => set(side === "A" ? { teamAShort: e.target.value } : { teamBShort: e.target.value })}
          />
        </div>
      ))}

      <div className="match-form-row">
        <Input
          id="match-start"
          label="Start time (your local time)"
          type="datetime-local"
          required
          value={form.start}
          onChange={(e) => {
            set({ start: e.target.value });
            setPastConfirmed(false);
          }}
        />
        <Select
          id="match-format"
          label="Format"
          options={FORMATS.includes(form.format) ? FORMATS : [form.format, ...FORMATS]}
          value={form.format}
          onChange={(e) => set({ format: e.target.value })}
        />
      </div>

      <Input
        id="match-venue"
        label="Venue"
        required
        maxLength={150}
        value={form.venue}
        onChange={(e) => set({ venue: e.target.value })}
      />

      {match && (
        <Input
          id="match-score"
          label="Score shown in the app (optional)"
          placeholder="IND 142/4 (16.2 ov)"
          maxLength={150}
          value={form.score}
          onChange={(e) => set({ score: e.target.value })}
        />
      )}

      {isPast && (
        <label className="match-form-warning">
          <input type="checkbox" checked={pastConfirmed} onChange={(e) => setPastConfirmed(e.target.checked)} />
          This start time has already passed, so nobody will be able to create a team or predict. Go ahead anyway.
        </label>
      )}

      {canReopenToss && (
        <label className="match-form-warning">
          <input type="checkbox" checked={reopenToss} onChange={(e) => setReopenToss(e.target.checked)} />
          The toss question has closed, and a later start doesn't open it again. If the toss hasn't been done yet, tick
          this to open it until 60 minutes before the start.
        </label>
      )}

      <ErrorBox errors={errors} />
      <div>
        <Button type="submit" loading={saving}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
