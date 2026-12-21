import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { fetchMatches } from '../../api/matches';
import { EmptyState } from '../../components/EmptyState';
import { LeaderboardView } from '../../components/LeaderboardView';
import { LoadFailed } from '../../components/LoadFailed';
import { Loader } from '../../components/Loader';
import { ScreenContainer } from '../../components/ScreenContainer';
import { Segments } from '../../components/Segments';
import { useScreenData } from '../../hooks/useScreenData';
import { colors } from '../../theme/colors';
import { radii, spacing, typography } from '../../theme/spacing';
import type { Match } from '../../types/cricket';
import { hasStarted } from '../../utils/points';
import { PredictionLeaderboard } from './PredictionLeaderboard';

const BOARDS = ['Fantasy', 'Predictions'] as const;

/** The Leaderboard tab: the ranks of one match, or the overall ranks for predictions. */
export function LeaderboardScreen() {
  const [board, setBoard] = useState<(typeof BOARDS)[number]>('Fantasy');

  return (
    <ScreenContainer edges={['top']}>
      <Text style={styles.heading}>Leaderboard</Text>
      <Segments options={BOARDS} selected={board} onSelect={setBoard} style={styles.boards} />
      {board === 'Fantasy' ? <MatchLeaderboards /> : <PredictionLeaderboard />}
    </ScreenContainer>
  );
}

async function fetchStartedMatches() {
  const [live, completed] = await Promise.all([fetchMatches('Live'), fetchMatches('Completed')]);
  return [...live, ...completed].filter(hasStarted);
}

const chipLabel = ({ teamA, teamB, startTimeUtc }: Match) => {
  const date = new Date(startTimeUtc).toLocaleDateString([], { day: 'numeric', month: 'short' });
  return `${teamA.shortName} v ${teamB.shortName} · ${date}`;
};

/** Choose a started match, live ones first, and see its ranks. */
function MatchLeaderboards() {
  const { data: matches, failed, refreshing, refresh } = useScreenData(fetchStartedMatches);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selected = matches?.find((match) => match.id === selectedId) ?? matches?.[0];

  if (!matches || !selected) {
    if (failed) return <LoadFailed title="Couldn't load matches" onRetry={refresh} retrying={refreshing} />;
    if (!matches) return <Loader label="Loading leaderboard…" />;
    return <EmptyState icon="🏆" title="No leaderboards yet" description="Ranks appear when a match starts." />;
  }

  return (
    <>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {matches.map((match) => {
            const isSelected = match.id === selected.id;
            return (
              <TouchableOpacity
                key={match.id}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                style={[styles.chip, isSelected && styles.chipSelected]}
                onPress={() => setSelectedId(match.id)}>
                <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>{chipLabel(match)}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
      <LeaderboardView key={selected.id} matchId={selected.id} />
    </>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.h2, color: colors.text, paddingHorizontal: spacing.md, paddingTop: spacing.sm },
  boards: { marginHorizontal: spacing.md, marginTop: spacing.sm },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.md, paddingTop: spacing.md },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.caption, color: colors.textMuted },
  chipTextSelected: { color: colors.textInverse, fontWeight: '700' },
});
