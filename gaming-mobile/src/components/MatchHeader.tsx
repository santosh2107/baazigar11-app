import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { spacing, typography } from '../theme/spacing';
import type { Match } from '../types/cricket';
import { MatchStatusBadge } from './MatchStatusBadge';
import { StartCountdown } from './StartCountdown';

interface Props {
  match: Match;
  /** Give this to show the time left, and to load the match again when it starts. */
  onStart?: () => void;
}

/** The top of a card about one match. */
export function MatchHeader({ match, onStart }: Props) {
  return (
    <>
      <View style={styles.row}>
        <Text style={styles.title}>{match.title}</Text>
        <MatchStatusBadge status={match.status} />
      </View>
      {onStart && match.status === 'Upcoming' && (
        <StartCountdown startTimeUtc={match.startTimeUtc} onEnd={onStart} style={styles.countdown} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  title: { ...typography.h3, color: colors.text, flex: 1 },
  countdown: { ...typography.bodyBold, color: colors.accent, marginTop: spacing.xs },
});
