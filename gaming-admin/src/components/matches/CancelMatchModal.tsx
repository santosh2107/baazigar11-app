import { useState } from "react";
import { apiErrors, setMatchStatus, type AdminMatch } from "../../lib/matches";
import { Button } from "../ui/Button";
import { ErrorBox } from "../ui/ErrorBox";
import { Modal } from "../ui/Modal";
import "./matches.css";

interface CancelMatchModalProps {
  match: AdminMatch;
  onClose: () => void;
  onCancelled: (match: AdminMatch) => void;
}

export function CancelMatchModal({ match, onClose, onCancelled }: CancelMatchModalProps) {
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const tossNote =
    match.tossWinnerId !== null
      ? "Toss predictions still count."
      : `Toss predictions count only if you ${match.status === "Upcoming" ? "mark it live and " : ""}enter the toss winner first.`;

  const handleCancel = async () => {
    setErrors([]);
    setSaving(true);
    try {
      onCancelled(await setMatchStatus(match, "Cancelled"));
    } catch (error) {
      setErrors(apiErrors(error));
      setSaving(false);
    }
  };

  return (
    <Modal title="Cancel this match?" open onClose={onClose}>
      <div className="match-form">
        <div>
          <strong>{match.title}</strong> will show as "Cancelled" in the app. Its teams and winner predictions get no
          points.{match.predictions > 0 && ` ${tossNote}`}
          {match.userTeams > 0 && ` Saved teams affected: ${match.userTeams}.`} You can restore it later.
        </div>
        <ErrorBox errors={errors} />
        <div className="match-actions">
          <Button variant="danger" loading={saving} onClick={handleCancel}>
            Yes, cancel match
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Keep match
          </Button>
        </div>
      </div>
    </Modal>
  );
}
