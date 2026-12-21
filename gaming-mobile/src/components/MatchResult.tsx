import React from 'react';
import { StyleProp, Text, TextStyle } from 'react-native';
import type { Match } from '../types/cricket';

/** Who won the toss and the match. Shows nothing until the admin has entered it. */
export function MatchResult({ match, style }: { match: Match; style?: StyleProp<TextStyle> }) {
  const nameOf = (teamId: number | null) => [match.teamA, match.teamB].find((team) => team.id === teamId)?.name;
  const toss = nameOf(match.tossWinnerId);
  const winner = nameOf(match.winnerId);

  return (
    <>
      {(toss || match.noToss) && <Text style={style}>{toss ? `Toss won by ${toss}` : 'No toss'}</Text>}
      {(winner || match.noWinner) && <Text style={style}>{winner ? `Match won by ${winner}` : 'No winner'}</Text>}
    </>
  );
}
