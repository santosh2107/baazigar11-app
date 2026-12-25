import React from 'react';
import type { Answer } from '../types/cricket';
import { Badge } from './Badge';

/** What an answer has earned. The server marks it when the admin has finalized the match. */
export function AnswerBadge({ answer: { status, points } }: { answer: Answer }) {
  if (status === 'Correct') return <Badge tone="success">{`Correct +${points}`}</Badge>;
  if (status === 'Wrong') return <Badge tone="danger">Wrong</Badge>;
  return <Badge>{status === 'Void' ? "Doesn't count" : 'Waiting for result'}</Badge>;
}
