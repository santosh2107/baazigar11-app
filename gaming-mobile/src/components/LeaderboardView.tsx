import React, { useCallback } from 'react';
import { StyleSheet, Text } from 'react-native';
import { fetchLeaderboard } from '../api/leaderboard';
import { useMatchData } from '../hooks/useMatchData';
import { colors } from '../theme/colors';
import { spacing, typography } from '../theme/spacing';
import type { Match } from '../types/cricket';
import { Card } from './Card';
import { LoadFailed } from './LoadFailed';
import { Loader } from './Loader';
import { MatchHeader } from './MatchHeader';
import { PointsNote } from './PointsNote';
import { RankingList } from './RankingList';

/** The ranks of one match. Give it a `key` per match so one match's ranks never show under another. */
export function LeaderboardView({ matchId }: { matchId: number }) {
  const { data, failed, refreshing, load, refresh } = useMatchData(
    useCallback(() => fetchLeaderboard(matchId), [matchId]),
  );

  if (!data) {
    return failed ? (
      <LoadFailed title="Couldn't load the leaderboard" onRetry={refresh} retrying={refreshing} />
    ) : (
      <Loader label="Loading leaderboard…" />
    );
  }

  const { match, joined, rows } = data;

  return (
    <RankingList
      ranking={data}
      header={
        <>
          {failed && <Text style={styles.error}>Couldn't update the leaderboard. Pull down to retry.</Text>}
          <Card>
            <MatchHeader match={match} onStart={load} />
            {match.scoreSummary && <Text style={styles.score}>{match.scoreSummary}</Text>}
            <Text style={styles.detail}>{`${joined} ${joined === 1 ? 'user has' : 'users have'} joined`}</Text>
            <PointsNote match={match} style={styles.detail} />
            {rows.length > 0 && !rows.some((row) => row.isMe) && (
              <Text style={styles.detail}>You don't have a team in this match.</Text>
            )}
          </Card>
        </>
      }
      empty={emptyText(match)}
      refreshing={refreshing}
      onRefresh={refresh}
    />
  );
}

function emptyText({ status }: Match) {
  if (status === 'Upcoming') return { title: 'No ranks yet', description: 'Ranks appear when the match starts.' };
  if (status === 'Cancelled') return { title: 'Match cancelled', description: 'No points are given.' };
  return { title: 'Nobody joined this match' };
}

const styles = StyleSheet.create({
  error: { ...typography.caption, color: colors.danger, marginBottom: spacing.sm },
  score: { ...typography.bodyBold, color: colors.primaryDark, marginTop: spacing.xs },
  detail: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
});
