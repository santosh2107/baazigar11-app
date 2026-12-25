import React, { useCallback } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenContainer } from '../../components/ScreenContainer';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { LoadFailed } from '../../components/LoadFailed';
import { Loader } from '../../components/Loader';
import { MatchResult } from '../../components/MatchResult';
import { MatchStatusBadge } from '../../components/MatchStatusBadge';
import { PointsNote } from '../../components/PointsNote';
import { StartCountdown } from '../../components/StartCountdown';
import { fetchMatch, fetchMatchPlayers } from '../../api/matches';
import { fetchMyTeam } from '../../api/teams';
import { useMatchData } from '../../hooks/useMatchData';
import type { MainStackParamList } from '../../navigation/MainNavigator';
import { colors } from '../../theme/colors';
import { spacing, typography } from '../../theme/spacing';
import type { Match, MatchPlayer, Team } from '../../types/cricket';
import { formatDateTime, formatPoints, hasStarted } from '../../utils/points';

type Props = NativeStackScreenProps<MainStackParamList, 'MatchDetails'>;

export function MatchDetailsScreen({ navigation, route }: Props) {
  const { matchId } = route.params;
  const { data, failed, refreshing, load, refresh } = useMatchData(
    useCallback(async () => {
      const [match, players, team] = await Promise.all([
        fetchMatch(matchId),
        fetchMatchPlayers(matchId),
        fetchMyTeam(matchId),
      ]);
      return { match, players, hasTeam: team !== null };
    }, [matchId]),
  );

  if (!data) {
    return (
      <ScreenContainer edges={['bottom']}>
        {failed ? (
          <LoadFailed title="Couldn't load this match" onRetry={refresh} retrying={refreshing} />
        ) : (
          <Loader label="Loading match…" />
        )}
      </ScreenContainer>
    );
  }

  const { match, players, hasTeam } = data;

  return (
    <ScreenContainer edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} />}>
        {failed && <Text style={styles.error}>Couldn't update this match. Pull down to retry.</Text>}
        <MatchSummary match={match} onStart={load} />
        {hasTeam ? (
          <Button
            title="View my team"
            style={styles.action}
            onPress={() => navigation.navigate('MyTeam', { matchId })}
          />
        ) : match.status === 'Upcoming' ? (
          <Button
            title="Create team"
            style={styles.action}
            disabled={!match.squadsReady}
            onPress={() => navigation.navigate('TeamEditor', { matchId })}
          />
        ) : null}
        <View style={styles.moreActions}>
          <Button
            title={match.status === 'Upcoming' ? 'Predict' : 'My predictions'}
            variant="secondary"
            style={styles.moreAction}
            onPress={() => navigation.navigate('Predict', { matchId })}
          />
          {match.status !== 'Cancelled' && (
            <Button
              title="Leaderboard"
              variant="secondary"
              style={styles.moreAction}
              onPress={() => navigation.navigate('MatchLeaderboard', { matchId })}
            />
          )}
        </View>
        {players.length === 0 ? (
          <EmptyState
            icon="👥"
            title="Players not announced yet"
            description="Check back closer to the start of the match."
          />
        ) : (
          [match.teamA, match.teamB].map((team) => (
            <TeamPlayers
              key={team.id}
              team={team}
              players={players.filter((player) => player.teamId === team.id)}
              showPoints={hasStarted(match)}
            />
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

function MatchSummary({ match, onStart }: { match: Match; onStart: () => void }) {
  return (
    <Card>
      <View style={styles.row}>
        <Text style={styles.format}>{match.format}</Text>
        <MatchStatusBadge status={match.status} />
      </View>
      <View style={styles.teams}>
        <Text style={styles.teamName}>{match.teamA.name}</Text>
        <Text style={styles.vs}>vs</Text>
        <Text style={styles.teamName}>{match.teamB.name}</Text>
      </View>

      {match.scoreSummary && <Text style={styles.score}>{match.scoreSummary}</Text>}
      {match.status === 'Upcoming' && (
        <StartCountdown startTimeUtc={match.startTimeUtc} onEnd={onStart} style={styles.countdown} />
      )}
      {match.status === 'Cancelled' && (
        <Text style={styles.detail}>This match was cancelled. Teams get no points.</Text>
      )}

      <Text style={styles.detail}>🗓 {formatDateTime(match.startTimeUtc)}</Text>
      <Text style={styles.detail}>📍 {match.venue}</Text>
      <MatchResult match={match} style={styles.detail} />
      <PointsNote match={match} style={styles.detail} />
    </Card>
  );
}

function TeamPlayers({ team, players, showPoints }: { team: Team; players: MatchPlayer[]; showPoints: boolean }) {
  return (
    <Card style={styles.teamCard}>
      <View style={styles.row}>
        <Text style={styles.teamTitle}>{team.name}</Text>
        <Text style={styles.format}>{players.length === 0 ? '' : showPoints ? 'Points' : 'Credits'}</Text>
      </View>
      {players.length === 0 && <Text style={styles.playerRole}>Players not announced yet</Text>}
      {players.map((player) => (
        <View key={player.playerId} style={styles.player}>
          <Text style={styles.playerRole}>{player.role}</Text>
          <Text style={styles.playerName} numberOfLines={1}>
            {player.name}
          </Text>
          <Text style={styles.playerNumber}>
            {!showPoints ? player.credits.toFixed(1) : player.inPlayingXi ? formatPoints(player.points) : '–'}
          </Text>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: spacing.xl },
  error: { ...typography.caption, color: colors.danger, marginBottom: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  format: { ...typography.label, color: colors.textMuted },
  teams: { alignItems: 'center', marginVertical: spacing.md, gap: spacing.xs },
  teamName: { ...typography.h2, color: colors.text, textAlign: 'center' },
  vs: { ...typography.caption, color: colors.textMuted },
  score: { ...typography.h3, color: colors.primaryDark, textAlign: 'center', marginBottom: spacing.sm },
  countdown: { ...typography.bodyBold, color: colors.accent, textAlign: 'center', marginBottom: spacing.sm },
  detail: { ...typography.caption, color: colors.textMuted, textAlign: 'center', marginTop: spacing.xs },
  action: { marginTop: spacing.md },
  moreActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  moreAction: { flex: 1 },
  teamCard: { marginTop: spacing.md },
  teamTitle: { ...typography.h3, color: colors.text },
  player: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: spacing.xs,
  },
  playerRole: { ...typography.label, color: colors.textMuted, minWidth: 48 },
  playerName: { ...typography.body, color: colors.text, flex: 1 },
  playerNumber: { ...typography.bodyBold, color: colors.text },
});
