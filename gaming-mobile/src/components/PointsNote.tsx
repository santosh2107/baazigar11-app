import React from 'react';
import { StyleProp, Text, TextStyle } from 'react-native';
import type { Match } from '../types/cricket';
import { formatTime, hasStarted } from '../utils/points';

/** Says how far the points can be trusted. Shows nothing before the match starts or if it was cancelled. */
export function PointsNote({ match, style }: { match: Match; style?: StyleProp<TextStyle> }) {
  if (!hasStarted(match)) return null;
  return (
    <Text style={style}>
      {match.isFinal ? 'Final points' : `Points are not final. Last updated ${formatTime(match.updatedAtUtc)}`}
    </Text>
  );
}
