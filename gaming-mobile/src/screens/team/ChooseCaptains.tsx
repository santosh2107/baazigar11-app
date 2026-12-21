import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../../theme/colors';
import { radii, spacing, typography } from '../../theme/spacing';
import type { Match, MatchPlayer } from '../../types/cricket';
import { ROLES } from '../../utils/teamRules';

interface Props {
  match: Match;
  chosen: MatchPlayer[];
  captainId: number | null;
  viceCaptainId: number | null;
  disabled: boolean;
  onChange: (captainId: number | null, viceCaptainId: number | null) => void;
}

export function ChooseCaptains({ match, chosen, captainId, viceCaptainId, disabled, onChange }: Props) {
  // Giving one player the other badge moves it, so the same player never has both.
  const setCaptain = (id: number) => onChange(id, viceCaptainId === id ? null : viceCaptainId);
  const setViceCaptain = (id: number) => onChange(captainId === id ? null : captainId, id);

  return (
    <ScrollView contentContainerStyle={styles.list}>
      <Text style={styles.help}>The captain (C) gets 2x points, and the vice-captain (VC) gets 1.5x points.</Text>
      {ROLES.flatMap((role) => chosen.filter((player) => player.role === role)).map((player) => (
        <View key={player.playerId} style={styles.player}>
          <View style={styles.playerText}>
            <Text style={styles.playerName} numberOfLines={1}>
              {player.name}
            </Text>
            <Text style={styles.playerTeam}>
              {`${player.teamId === match.teamA.id ? match.teamA.shortName : match.teamB.shortName} · ${player.role}`}
            </Text>
          </View>
          <Pick
            label="C"
            name={`Captain: ${player.name}`}
            selected={captainId === player.playerId}
            disabled={disabled}
            onPress={() => setCaptain(player.playerId)}
          />
          <Pick
            label="VC"
            name={`Vice-captain: ${player.name}`}
            selected={viceCaptainId === player.playerId}
            disabled={disabled}
            onPress={() => setViceCaptain(player.playerId)}
          />
        </View>
      ))}
    </ScrollView>
  );
}

interface PickProps {
  label: string;
  name: string;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}

function Pick({ label, name, selected, disabled, onPress }: PickProps) {
  return (
    <TouchableOpacity
      accessibilityRole="radio"
      accessibilityLabel={name}
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      style={[styles.pick, selected && styles.pickSelected]}
      onPress={onPress}>
      <Text style={[styles.pickText, selected && styles.pickTextSelected]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.md, gap: spacing.sm },
  help: { ...typography.body, color: colors.textMuted, marginBottom: spacing.xs },
  player: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  playerText: { flex: 1 },
  playerName: { ...typography.bodyBold, color: colors.text },
  playerTeam: { ...typography.caption, color: colors.textMuted },
  pick: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  pickText: { ...typography.bodyBold, color: colors.textMuted },
  pickTextSelected: { color: colors.textInverse },
});
