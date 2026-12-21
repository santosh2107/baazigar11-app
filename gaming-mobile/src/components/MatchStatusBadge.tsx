import React from 'react';
import { Badge } from './Badge';
import type { MatchStatus } from '../types/cricket';

export function MatchStatusBadge({ status }: { status: MatchStatus }) {
  const tone = status === 'Live' ? 'danger' : status === 'Upcoming' ? 'warning' : 'neutral';
  return <Badge tone={tone}>{status === 'Live' ? '● LIVE' : status}</Badge>;
}
