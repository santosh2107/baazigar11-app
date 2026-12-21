import React, { PropsWithChildren } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { fetchMyGames } from '../api/games';
import { AnswerBadge } from '../components/AnswerBadge';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { LoadFailed } from '../components/LoadFailed';
import { Loader } from '../components/Loader';
import { MatchHeader } from '../components/MatchHeader';
import { PointsNote } from '../components/PointsNote';
import { ScreenContainer } from '../components/ScreenContainer';
import { useScreenData } from '../hooks/useScreenData';
import type { MainStackParamList } from '../navigation/MainNavigator';
import { colors } from '../theme/colors';
import { spacing, typography } from '../theme/spacing';
import type { MyGame } from '../types/cricket';
import { formatDateTime, formatPoints, pointsCanChange } from '../utils/points';
import { teamOf } from '../utils/teamRules';

/** Every match the user has a team or a prediction in. */
export function MyGamesScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const { data, failed, refreshing, load, refresh } = useScreenData(fetchMyGames, (games) =>
    games.some(({ match }) => pointsCanChange(match)),
  );

  return (
    <ScreenContainer edges={['top']}>
      <Text style={styles.heading}>My Games</Text>
      {data ? (
        <FlatList
          data={data}
          keyExtractor={({ match }) => String(match.id)}
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} />}
          ListHeaderComponent={
            failed ? <Text style={styles.error}>Couldn't update your games. Pull down to retry.</Text> : undefined
          }
          renderItem={({ item }) => (
            <GameCard
              game={item}
              onPress={() => navigation.navigate('MatchDetails', { matchId: item.match.id })}
              onStart={load}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="🎮"
              title="No games yet"
              description="Create a team or predict a match on Home, and it will show up here."
            />
          }
        />
      ) : failed ? (
        <LoadFailed title="Couldn't load your games" onRetry={refresh} retrying={refreshing} />
      ) : (
        <Loader label="Loading your games…" />
      )}
    </ScreenContainer>
  );
}

interface GameCardProps {
  game: MyGame;
  onPress: () => void;
  onStart: () => void;
}

function GameCard({ game: { match, team, winner, toss }, onPress, onStart }: GameCardProps) {
  return (
    <TouchableOpacity activeOpacity={0.8} accessibilityRole="button" onPress={onPress}>
      <Card style={styles.card}>
        <MatchHeader match={match} onStart={onStart} />
        <Text style={styles.detail}>🗓 {formatDateTime(match.startTimeUtc)}</Text>
        {team && (
          <Line label="My team">
            <Text style={styles.value}>
              {team.points !== null
                ? `${formatPoints(team.points)} points · Rank ${team.rank}`
                : match.status === 'Cancelled'
                ? 'No points'
                : 'Saved'}
            </Text>
          </Line>
        )}
        {winner && (
          <Line label={`Match winner: ${teamOf(winner, match).shortName}`}>
            <AnswerBadge answer={winner} />
          </Line>
        )}
        {toss && (
          <Line label={`Toss winner: ${teamOf(toss, match).shortName}`}>
            <AnswerBadge answer={toss} />
          </Line>
        )}
        <PointsNote match={match} style={styles.detail} />
      </Card>
    </TouchableOpacity>
  );
}

function Line({ label, children }: PropsWithChildren<{ label: string }>) {
  return (
    <View style={styles.line}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.h2, color: colors.text, paddingHorizontal: spacing.md, paddingTop: spacing.sm },
  content: { padding: spacing.md, paddingBottom: spacing.xl },
  error: { ...typography.caption, color: colors.danger, marginBottom: spacing.sm },
  card: { marginBottom: spacing.md },
  detail: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    marginTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  label: { ...typography.body, color: colors.text, flex: 1 },
  value: { ...typography.bodyBold, color: colors.text },
});
