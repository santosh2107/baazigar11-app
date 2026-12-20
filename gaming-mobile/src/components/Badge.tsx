import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { radii, spacing, typography } from '../theme/spacing';

type Tone = 'success' | 'warning' | 'danger' | 'neutral';

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: string }) {
  return (
    <View style={[styles.badge, toneStyles[tone].badge]}>
      <Text style={[styles.text, toneStyles[tone].text]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
    alignSelf: 'flex-start',
  },
  text: { ...typography.label },
});

const toneStyles: Record<Tone, { badge: object; text: object }> = {
  success: { badge: { backgroundColor: colors.successLight }, text: { color: colors.success } },
  warning: { badge: { backgroundColor: colors.warningLight }, text: { color: colors.warning } },
  danger: { badge: { backgroundColor: colors.dangerLight }, text: { color: colors.danger } },
  neutral: { badge: { backgroundColor: colors.surfaceMuted }, text: { color: colors.textMuted } },
};
