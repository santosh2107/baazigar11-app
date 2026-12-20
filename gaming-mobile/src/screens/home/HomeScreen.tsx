import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { MatchCard } from '../../components/MatchCard';
import { EmptyState } from '../../components/EmptyState';
import { Loader } from '../../components/Loader';
import { colors } from '../../theme/colors';
import { radii, spacing, typography } from '../../theme/spacing';
import { fetchMatches } from '../../api/matches';
import type { Match, MatchStatus } from '../../types/cricket';
import { useAuthStore } from '../../store/authStore';

type TopTab = 'Fantasy' | 'Predict';
const STATUS_FILTERS: MatchStatus[] = ['Upcoming', 'Live', 'Completed'];

export function HomeScreen() {
  const profile = useAuthStore((s) => s.profile);
  const [topTab, setTopTab] = useState<TopTab>('Fantasy');
  const [statusFilter, setStatusFilter] = useState<MatchStatus>('Live');
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadMatches = useCallback(async (status: MatchStatus) => {
    try {
      setErrorMessage(null);
      const result = await fetchMatches(status);
      setMatches(result);
    } catch {
      setErrorMessage("Couldn't load matches. Pull down to retry.");
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    loadMatches(statusFilter).finally(() => setLoading(false));
  }, [statusFilter, loadMatches]);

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

        <View style={styles.topTabs}>
          {(['Fantasy', 'Predict'] as TopTab[]).map((tab) => (
            <TouchableOpacity key={tab} style={[styles.topTab, topTab === tab && styles.topTabActive]} onPress={() => setTopTab(tab)}>
              <Text style={[styles.topTabText, topTab === tab && styles.topTabTextActive]}>{tab}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <FlatList
        data={matches}
        keyExtractor={(item) => item.id}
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
                  onPress={() => setStatusFilter(status)}>
                  <Text style={[styles.filterChipText, statusFilter === status && styles.filterChipTextActive]}>
                    {status}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {errorMessage && <Text style={styles.errorText}>{errorMessage}</Text>}
          </>
        }
        renderItem={({ item }) => <MatchCard match={item} />}
        ListEmptyComponent={
          loading ? (
            <Loader label="Loading matches…" />
          ) : (
            <EmptyState title={`No ${statusFilter.toLowerCase()} matches`} description="Check back soon for more cricket action." />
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
  topTabs: { flexDirection: 'row', marginTop: spacing.md, backgroundColor: colors.surfaceMuted, borderRadius: radii.pill, padding: 4 },
  topTab: { flex: 1, paddingVertical: spacing.sm, alignItems: 'center', borderRadius: radii.pill },
  topTabActive: { backgroundColor: colors.surface },
  topTabText: { ...typography.bodyBold, color: colors.textMuted },
  topTabTextActive: { color: colors.primary },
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
