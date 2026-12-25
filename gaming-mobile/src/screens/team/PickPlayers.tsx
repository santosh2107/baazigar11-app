import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../../theme/colors';
import { radii, spacing, typography } from '../../theme/spacing';
import type { Match, MatchPlayer, PlayerRole } from '../../types/cricket';
import { MAX_CREDITS, ROLES, TEAM_SIZE, teamOf, totalCredits, whyNotAdd } from '../../utils/teamRules';

interface Props {
  match: Match;
  players: MatchPlayer[];
  chosen: MatchPlayer[];
  disabled: boolean;
  onToggle: (player: MatchPlayer) => void;
  /** Tells the user why a tapped player can't be added. */
  onBlocked: (reason: string) => void;
}

export function PickPlayers({ match, players, chosen, disabled, onToggle, onBlocked }: Props) {
  const [role, setRole] = useState<PlayerRole>('WK');
  const creditsLeft = MAX_CREDITS - totalCredits(chosen);
  const count = (teamId: number) => chosen.filter((player) => player.teamId === teamId).length;

  return (
    <View style={styles.container}>
      <View style={styles.summary}>
        <Fact label="Players" value={`${chosen.length}/${TEAM_SIZE}`} />
        <Fact label={match.teamA.shortName} value={String(count(match.teamA.id))} />
        <Fact label={match.teamB.shortName} value={String(count(match.teamB.id))} />
        <Fact label="Credits left" value={creditsLeft.toFixed(1)} warn={creditsLeft < 0} />
      </View>

      <View style={styles.tabs}>
        {ROLES.map((item) => (
          <TouchableOpacity
            key={item}
            accessibilityRole="tab"
            accessibilityState={{ selected: role === item }}
            style={[styles.tab, role === item && styles.tabActive]}
            onPress={() => setRole(item)}>
            <Text style={[styles.tabText, role === item && styles.tabTextActive]}>
              {`${item} (${chosen.filter((player) => player.role === item).length})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {players
          .filter((player) => player.role === role)
          .map((player) => {
            const isChosen = chosen.includes(player);
            const reason = isChosen ? null : whyNotAdd(player, chosen);
            const team = teamOf(player, match);
            return (
              <TouchableOpacity
                key={player.playerId}
                activeOpacity={0.7}
                disabled={disabled}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isChosen, disabled: disabled || reason !== null }}
                accessibilityLabel={`${player.name}, ${team.shortName}, ${player.credits} credits`}
                style={[styles.player, isChosen && styles.playerChosen, reason !== null && styles.playerBlocked]}
                onPress={() => (reason ? onBlocked(reason) : onToggle(player))}>
                <View style={styles.playerText}>
                  <Text style={styles.playerName} numberOfLines={1}>
                    {player.name}
                  </Text>
                  <Text style={styles.playerTeam}>{team.shortName}</Text>
                </View>
                <Text style={styles.credits}>{player.credits.toFixed(1)}</Text>
                <View style={[styles.mark, isChosen && styles.markChosen]}>
                  <Text style={[styles.markText, isChosen && styles.markTextChosen]}>{isChosen ? '✓' : '+'}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        {!players.some((player) => player.role === role) && (
          <Text style={styles.empty}>No players in this role yet.</Text>
        )}
      </ScrollView>
    </View>
  );
}

function Fact({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <View style={styles.fact}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={[styles.factValue, warn && styles.factWarn]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  summary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.navy,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  fact: { alignItems: 'center' },
  factLabel: { ...typography.caption, color: 'rgba(248,250,252,0.75)' },
  factValue: { ...typography.h3, color: colors.textInverse },
  factWarn: { color: colors.accent },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: colors.primary },
  tabText: { ...typography.label, color: colors.textMuted },
  tabTextActive: { color: colors.primaryDark },
  list: { padding: spacing.md, gap: spacing.sm },
  player: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  playerChosen: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  playerBlocked: { opacity: 0.45 },
  playerText: { flex: 1 },
  playerName: { ...typography.bodyBold, color: colors.text },
  playerTeam: { ...typography.caption, color: colors.textMuted },
  credits: { ...typography.bodyBold, color: colors.text },
  mark: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markChosen: { backgroundColor: colors.primary },
  markText: { ...typography.bodyBold, color: colors.primary },
  markTextChosen: { color: colors.textInverse },
  empty: { ...typography.body, color: colors.textMuted, textAlign: 'center', padding: spacing.lg },
});
