import React, { useCallback } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { fetchMatch, fetchMatchPlayers } from '../../api/matches';
import { fetchMyTeam } from '../../api/teams';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { Loader } from '../../components/Loader';
import { MatchStatusBadge } from '../../components/MatchStatusBadge';
import { PointsNote } from '../../components/PointsNote';
import { ScreenContainer } from '../../components/ScreenContainer';
import { StartCountdown } from '../../components/StartCountdown';
import { useMatchData } from '../../hooks/useMatchData';
import type { MainStackParamList } from '../../navigation/MainNavigator';
import { colors } from '../../theme/colors';
import { spacing, typography } from '../../theme/spacing';
import type { PlayerRole } from '../../types/cricket';
import { formatPoints, hasStarted, multiplier } from '../../utils/points';
import { ROLES, totalCredits } from '../../utils/teamRules';

type Props = NativeStackScreenProps<MainStackParamList, 'MyTeam'>;

const ROLE_TITLES: Record<PlayerRole, string> = {
  WK: 'Wicket-keepers',
  BAT: 'Batters',
  AR: 'All-rounders',
  BOWL: 'Bowlers',
};

export function MyTeamScreen({ navigation, route }: Props) {
  const { matchId } = route.params;
  const { data, failed, refreshing, load, refresh } = useMatchData(
    useCallback(async () => {
      const [match, players, team] = await Promise.all([
        fetchMatch(matchId),
        fetchMatchPlayers(matchId),
        fetchMyTeam(matchId),
      ]);
      return { match, players, team };
    }, [matchId]),
  );

  if (!data) {
    return (
      <ScreenContainer edges={['bottom']}>
        {failed ? (
          <View style={styles.failed}>
            <EmptyState title="Couldn't load your team" description="Check your internet connection and try again." />
            <Button title="Try again" onPress={refresh} loading={refreshing} />
          </View>
        ) : (
          <Loader label="Loading your team…" />
        )}
      </ScreenContainer>
    );
  }

  const { match, players, team } = data;
  const chosen = players.filter((player) => team?.playerIds.includes(player.playerId));
  const isOpen = match.status === 'Upcoming';
  const showPoints = hasStarted(match);

  return (
    <ScreenContainer edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} />}>
        {failed && <Text style={styles.error}>Couldn't update your team. Pull down to retry.</Text>}
        <Card>
          <View style={styles.row}>
            <Text style={styles.title}>{match.title}</Text>
            <MatchStatusBadge status={match.status} />
          </View>
          {isOpen ? (
            <StartCountdown startTimeUtc={match.startTimeUtc} onEnd={load} style={styles.countdown} />
          ) : (
            <Text style={styles.detail}>{match.status === 'Cancelled' ? 'No points are given.' : 'Your team is locked.'}</Text>
          )}
          {team && showPoints && (
            <>
              <Text style={styles.total}>{`${formatPoints(team.totalPoints)} points`}</Text>
              <PointsNote match={match} style={styles.detail} />
            </>
          )}
          {team && <Text style={styles.detail}>{`${totalCredits(chosen).toFixed(1)} of 100 credits used`}</Text>}
        </Card>

        {!team && <EmptyState title="No team for this match" />}
        {ROLES.filter((role) => chosen.some((player) => player.role === role)).map((role) => (
          <Card key={role} style={styles.group}>
            <Text style={styles.groupTitle}>{ROLE_TITLES[role]}</Text>
            {chosen
              .filter((player) => player.role === role)
              .map((player) => (
                <View key={player.playerId} style={styles.player}>
                  <Text style={styles.playerName} numberOfLines={1}>
                    {player.name}
                  </Text>
                  {player.playerId === team?.captainId && <Badge tone="success">C 2x</Badge>}
                  {player.playerId === team?.viceCaptainId && <Badge tone="warning">VC 1.5x</Badge>}
                  <Text style={styles.playerTeam}>
                    {player.teamId === match.teamA.id ? match.teamA.shortName : match.teamB.shortName}
                  </Text>
                  {team && showPoints && (
                    <Text style={styles.playerPoints}>
                      {player.inPlayingXi ? formatPoints(player.points * multiplier(player.playerId, team)) : '–'}
                    </Text>
                  )}
                </View>
              ))}
          </Card>
        ))}
      </ScrollView>
      {isOpen && match.squadsReady && (
        <View style={styles.footer}>
          <Button
            title={team ? 'Edit team' : 'Create team'}
            onPress={() => navigation.navigate('TeamEditor', { matchId })}
          />
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: spacing.xl },
  failed: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  error: { ...typography.caption, color: colors.danger, marginBottom: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  title: { ...typography.h3, color: colors.text, flex: 1 },
  countdown: { ...typography.bodyBold, color: colors.accent, marginTop: spacing.xs },
  total: { ...typography.h2, color: colors.primaryDark, marginTop: spacing.sm },
  detail: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
  group: { marginTop: spacing.md },
  groupTitle: { ...typography.label, color: colors.textMuted, marginBottom: spacing.xs },
  player: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  playerName: { ...typography.body, color: colors.text, flex: 1 },
  playerTeam: { ...typography.label, color: colors.textMuted, minWidth: 36, textAlign: 'right' },
  playerPoints: { ...typography.bodyBold, color: colors.text, minWidth: 40, textAlign: 'right' },
  footer: { padding: spacing.md, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
});
