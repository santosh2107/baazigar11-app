import React from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { radii, spacing, typography } from '../theme/spacing';
import type { LeaderboardRow, Ranking } from '../types/cricket';
import { formatPoints } from '../utils/points';
import { EmptyState } from './EmptyState';

interface Props {
  ranking: Ranking;
  header: React.ReactElement;
  /** Shown while nobody has a rank. */
  empty: { title: string; description?: string };
  refreshing: boolean;
  onRefresh: () => void;
}

/** Ranks, names and points. The user's own row stands apart if it is below the top 100. */
export function RankingList({ ranking: { joined, rows }, header, empty, refreshing, onRefresh }: Props) {
  return (
    <FlatList
      data={rows}
      // A row holds no user id, so its place in the list is its key.
      keyExtractor={(_, index) => String(index)}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
      ListHeaderComponent={header}
      ListHeaderComponentStyle={styles.header}
      renderItem={({ item, index }) => (
        <Row row={item} isBelowTop={index > 0 && index === rows.length - 1 && joined > rows.length && item.isMe} />
      )}
      ListEmptyComponent={<EmptyState icon="🏆" {...empty} />}
    />
  );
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
  header: { marginBottom: spacing.md },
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
