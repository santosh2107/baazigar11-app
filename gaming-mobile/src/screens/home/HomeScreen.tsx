import React, { useCallback, useRef, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ScreenContainer } from '../../components/ScreenContainer';
import { MatchCard } from '../../components/MatchCard';
import { EmptyState } from '../../components/EmptyState';
import { Loader } from '../../components/Loader';
import { Segments } from '../../components/Segments';
import { colors } from '../../theme/colors';
import { radii, spacing, typography } from '../../theme/spacing';
import { fetchMatches } from '../../api/matches';
import type { MainStackParamList } from '../../navigation/MainNavigator';
import type { Match, MatchStatus } from '../../types/cricket';
import { useAuthStore } from '../../store/authStore';

const TOP_TABS = ['Fantasy', 'Predict'] as const;
const STATUS_FILTERS: MatchStatus[] = ['Upcoming', 'Live', 'Completed'];
const START_CHECK_MS = 3000;
const START_GRACE_MS = 1000;

/** When the first listed match that hasn't started yet is due to start, or null if there is none. */
function soonestStart(matches: Match[]): number | null {
  const now = Date.now();
  const starts = matches
    .filter((m) => m.status === 'Upcoming')
    .map((m) => new Date(m.startTimeUtc).getTime())
    .filter((start) => start > now);
  return starts.length > 0 ? Math.min(...starts) : null;
}

export function HomeScreen() {
  const profile = useAuthStore((s) => s.profile);
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const [topTab, setTopTab] = useState<(typeof TOP_TABS)[number]>('Fantasy');
  const [statusFilter, setStatusFilter] = useState<MatchStatus>('Upcoming');
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const latestRequest = useRef(0);

  const loadMatches = useCallback(async (status: MatchStatus) => {
    // A slow answer for a tab the user has already left must not replace the current list.
    const request = ++latestRequest.current;
    try {
      const result = await fetchMatches(status);
      if (request !== latestRequest.current) return;
      setMatches(result);
      setErrorMessage(null);
    } catch {
      if (request !== latestRequest.current) return;
      setErrorMessage("Couldn't load matches. Pull down to retry.");
    }
    setLoading(false);
  }, []);

  // Runs for a new filter, and again whenever the user comes back to this screen.
  useFocusEffect(
    useCallback(() => {
      loadMatches(statusFilter);
    }, [statusFilter, loadMatches]),
  );

  // The server moves a match to Live at its start time, so ask again once the soonest listed start has passed.
  const nextStart = soonestStart(matches);
  useFocusEffect(
    useCallback(() => {
      if (nextStart === null) return;
      const timer = setInterval(() => {
        if (Date.now() < nextStart + START_GRACE_MS) return;
        clearInterval(timer);
        loadMatches(statusFilter);
      }, START_CHECK_MS);
      return () => clearInterval(timer);
    }, [nextStart, statusFilter, loadMatches]),
  );

  const handleFilter = (status: MatchStatus) => {
    if (status === statusFilter) return;
    setMatches([]);
    setErrorMessage(null);
    setLoading(true);
    setStatusFilter(status);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadMatches(statusFilter);
    setRefreshing(false);
  };

  return (
    <ScreenContainer edges={['top']}>
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <Text style={styles.brand}>🏏 Baazigar11</Text>
          <View style={styles.profileIcon}>
            <Text style={styles.profileIconText}>{(profile?.fullName ?? 'P').charAt(0).toUpperCase()}</Text>
          </View>
        </View>

        <Segments options={TOP_TABS} selected={topTab} onSelect={setTopTab} style={styles.topTabs} />
      </View>

      <FlatList
        data={matches}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[colors.primary]} />}
        ListHeaderComponent={
          <>
            <View style={styles.banner}>
              <Text style={styles.bannerTitle}>
                {topTab === 'Fantasy' ? 'Build your dream XI 🏆' : 'Predict & climb the leaderboard 🔮'}
              </Text>
              <Text style={styles.bannerSubtitle}>100% free to play — win virtual points, not cash.</Text>
            </View>

            <View style={styles.filterRow}>
              {STATUS_FILTERS.map((status) => (
                <TouchableOpacity
                  key={status}
                  style={[styles.filterChip, statusFilter === status && styles.filterChipActive]}
                  onPress={() => handleFilter(status)}>
                  <Text style={[styles.filterChipText, statusFilter === status && styles.filterChipTextActive]}>
                    {status}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {errorMessage && <Text style={styles.errorText}>{errorMessage}</Text>}
          </>
        }
        renderItem={({ item }) => (
          <MatchCard
            match={item}
            onPress={() => navigation.navigate(topTab === 'Predict' ? 'Predict' : 'MatchDetails', { matchId: item.id })}
          />
        )}
        ListEmptyComponent={
          loading ? (
            <Loader label="Loading matches…" />
          ) : errorMessage ? undefined : (
            <EmptyState
              title={`No ${statusFilter.toLowerCase()} matches`}
              description="Check back soon for more cricket action."
            />
          )
        }
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  brandRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { ...typography.h3, color: colors.text },
  profileIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileIconText: { ...typography.bodyBold, color: colors.textInverse },
  topTabs: { marginTop: spacing.md },
  listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  banner: { backgroundColor: colors.navy, borderRadius: radii.lg, padding: spacing.lg, marginTop: spacing.md },
  bannerTitle: { ...typography.h3, color: colors.textInverse },
  bannerSubtitle: { ...typography.caption, color: 'rgba(248,250,252,0.75)', marginTop: spacing.xs },
  filterRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, marginBottom: spacing.sm },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterChipText: { ...typography.caption, color: colors.textMuted },
  filterChipTextActive: { color: colors.textInverse, fontWeight: '700' },
  errorText: { ...typography.caption, color: colors.danger, marginBottom: spacing.sm },
});
