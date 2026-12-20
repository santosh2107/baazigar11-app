import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from './Card';
import { Badge } from './Badge';
import { colors } from '../theme/colors';
import { spacing, typography } from '../theme/spacing';
import type { Match } from '../types/cricket';
import { useCountdown } from '../hooks/useCountdown';

function TeamBadge({ shortName }: { shortName: string }) {
  return (
    <View style={styles.teamIcon}>
      <Text style={styles.teamIconText}>{shortName.slice(0, 3)}</Text>
    </View>
  );
}

export function MatchCard({ match }: { match: Match }) {
  const countdown = useCountdown(match.startTimeUtc);
  const statusTone = match.status === 'Live' ? 'danger' : match.status === 'Upcoming' ? 'warning' : 'neutral';

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.format}>{match.format}</Text>
        <Badge tone={statusTone}>{match.status === 'Live' ? '● LIVE' : match.status}</Badge>
      </View>

      <Text style={styles.title} numberOfLines={1}>
        {match.title}
      </Text>

      <View style={styles.teamsRow}>
        <View style={styles.teamColumn}>
          <TeamBadge shortName={match.teamA.shortName} />
          <Text style={styles.teamName}>{match.teamA.shortName}</Text>
        </View>
        <Text style={styles.vs}>vs</Text>
        <View style={styles.teamColumn}>
          <TeamBadge shortName={match.teamB.shortName} />
          <Text style={styles.teamName}>{match.teamB.shortName}</Text>
        </View>
      </View>

      {match.scoreSummary ? (
        <Text style={styles.score} numberOfLines={1}>
          {match.scoreSummary}
        </Text>
      ) : match.status === 'Upcoming' ? (
        <Text style={styles.countdown}>Starts in {countdown}</Text>
      ) : null}

      <Text style={styles.venue} numberOfLines={1}>
        📍 {match.venue}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  format: { ...typography.label, color: colors.textMuted },
  title: { ...typography.bodyBold, marginTop: spacing.xs, color: colors.text },
  teamsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
    gap: spacing.lg,
  },
  teamColumn: { alignItems: 'center', gap: spacing.xs },
  teamIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  teamIconText: { ...typography.label, color: colors.primaryDark },
  teamName: { ...typography.caption, color: colors.text },
  vs: { ...typography.caption, color: colors.textMuted },
  score: { ...typography.bodyBold, color: colors.primaryDark, marginTop: spacing.md, textAlign: 'center' },
  countdown: { ...typography.caption, color: colors.accent, marginTop: spacing.md, textAlign: 'center' },
  venue: { ...typography.caption, color: colors.textMuted, marginTop: spacing.sm, textAlign: 'center' },
});
