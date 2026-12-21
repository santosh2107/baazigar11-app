import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { fetchMatches } from '../../api/matches';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { LeaderboardView } from '../../components/LeaderboardView';
import { Loader } from '../../components/Loader';
import { ScreenContainer } from '../../components/ScreenContainer';
import { colors } from '../../theme/colors';
import { radii, spacing, typography } from '../../theme/spacing';
import type { Match } from '../../types/cricket';
import { hasStarted } from '../../utils/points';

const chipLabel = ({ teamA, teamB, startTimeUtc }: Match) => {
  const date = new Date(startTimeUtc).toLocaleDateString([], { day: 'numeric', month: 'short' });
  return `${teamA.shortName} v ${teamB.shortName} · ${date}`;
};

/** The Leaderboard tab: choose a started match, live ones first, and see its ranks. */
export function LeaderboardScreen() {
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const [live, completed] = await Promise.all([fetchMatches('Live'), fetchMatches('Completed')]);
      setMatches([...live, ...completed].filter(hasStarted));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const retry = async () => {
    setRetrying(true);
    await load();
    setRetrying(false);
  };

  const selected = matches?.find((match) => match.id === selectedId) ?? matches?.[0];

  return (
    <ScreenContainer edges={['top']}>
      <Text style={styles.heading}>Leaderboard</Text>
      {matches && matches.length > 0 && (
        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {matches.map((match) => {
              const isSelected = match.id === selected?.id;
              return (
                <TouchableOpacity
                  key={match.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  style={[styles.chip, isSelected && styles.chipSelected]}
                  onPress={() => setSelectedId(match.id)}>
                  <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                    {chipLabel(match)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {selected ? (
        <LeaderboardView key={selected.id} matchId={selected.id} />
      ) : failed ? (
        <View style={styles.message}>
          <EmptyState title="Couldn't load matches" description="Check your internet connection and try again." />
          <Button title="Try again" onPress={retry} loading={retrying} />
        </View>
      ) : matches ? (
        <EmptyState icon="🏆" title="No leaderboards yet" description="Ranks appear when a match starts." />
      ) : (
        <Loader label="Loading leaderboard…" />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.h2, color: colors.text, paddingHorizontal: spacing.md, paddingTop: spacing.sm },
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
  message: { flex: 1, justifyContent: 'center', padding: spacing.lg },
});
