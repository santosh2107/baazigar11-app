import React, { useCallback } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { fetchLeaderboard } from '../api/leaderboard';
import { useMatchData } from '../hooks/useMatchData';
import { colors } from '../theme/colors';
import { radii, spacing, typography } from '../theme/spacing';
import type { Leaderboard, LeaderboardRow } from '../types/cricket';
import { formatPoints } from '../utils/points';
import { Button } from './Button';
import { Card } from './Card';
import { EmptyState } from './EmptyState';
import { Loader } from './Loader';
import { MatchStatusBadge } from './MatchStatusBadge';
import { PointsNote } from './PointsNote';
import { StartCountdown } from './StartCountdown';

/** The ranks of one match. Give it a `key` per match so one match's ranks never show under another. */
export function LeaderboardView({ matchId }: { matchId: number }) {
  const { data, failed, refreshing, load, refresh } = useMatchData(
    useCallback(() => fetchLeaderboard(matchId), [matchId]),
  );

  if (!data) {
    return failed ? (
      <View style={styles.failed}>
        <EmptyState title="Couldn't load the leaderboard" description="Check your internet connection and try again." />
        <Button title="Try again" onPress={refresh} loading={refreshing} />
      </View>
    ) : (
      <Loader label="Loading leaderboard…" />
    );
  }

  const { match, joined, rows } = data;

  return (
    <FlatList
      data={rows}
      // A row holds no user id, so its place in the list is its key.
      keyExtractor={(_, index) => String(index)}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} />}
      ListHeaderComponent={
        <>
          {failed && <Text style={styles.error}>Couldn't update the leaderboard. Pull down to retry.</Text>}
          <Card style={styles.summary}>
            <View style={styles.titleRow}>
              <Text style={styles.title}>{match.title}</Text>
              <MatchStatusBadge status={match.status} />
            </View>
            {match.status === 'Upcoming' && (
              <StartCountdown startTimeUtc={match.startTimeUtc} onEnd={load} style={styles.countdown} />
            )}
            {match.scoreSummary && <Text style={styles.score}>{match.scoreSummary}</Text>}
            <Text style={styles.detail}>{`${joined} ${joined === 1 ? 'user has' : 'users have'} joined`}</Text>
            <PointsNote match={match} style={styles.detail} />
            {rows.length > 0 && !rows.some((row) => row.isMe) && (
              <Text style={styles.detail}>You don't have a team in this match.</Text>
            )}
          </Card>
        </>
      }
      renderItem={({ item, index }) => <Row row={item} isBelowTop={index > 0 && index === rows.length - 1 && joined > rows.length && item.isMe} />}
      ListEmptyComponent={<EmptyState icon="🏆" {...emptyText(data)} />}
    />
  );
}

function emptyText({ match }: Leaderboard) {
  if (match.status === 'Upcoming') return { title: 'No ranks yet', description: 'Ranks appear when the match starts.' };
  if (match.status === 'Cancelled') return { title: 'Match cancelled', description: 'No points are given.' };
  return { title: 'Nobody joined this match' };
}

function Row({ row, isBelowTop }: { row: LeaderboardRow; isBelowTop: boolean }) {
  return (
    <View style={[styles.row, row.isMe && styles.myRow, isBelowTop && styles.belowTop]}>
      <Text style={styles.rank}>{row.rank}</Text>
      <Text style={[styles.name, row.isMe && styles.myName]} numberOfLines={1}>
        {row.isMe ? `${row.name} (you)` : row.name}
      </Text>
      <Text style={styles.points}>{formatPoints(row.points)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: spacing.xl },
  failed: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  error: { ...typography.caption, color: colors.danger, marginBottom: spacing.sm },
  summary: { marginBottom: spacing.md },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  title: { ...typography.h3, color: colors.text, flex: 1 },
  countdown: { ...typography.bodyBold, color: colors.accent, marginTop: spacing.xs },
  score: { ...typography.bodyBold, color: colors.primaryDark, marginTop: spacing.xs },
  detail: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xs,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  myRow: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  belowTop: { marginTop: spacing.md },
  rank: { ...typography.bodyBold, color: colors.textMuted, minWidth: 36 },
  name: { ...typography.body, color: colors.text, flex: 1 },
  myName: { ...typography.bodyBold },
  points: { ...typography.bodyBold, color: colors.text },
});
