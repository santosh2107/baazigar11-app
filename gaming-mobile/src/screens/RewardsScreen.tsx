import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '../components/ScreenContainer';
import { Card } from '../components/Card';
import { colors } from '../theme/colors';
import { spacing, typography } from '../theme/spacing';

// MOCK DATA — Sprint 1 placeholder. Virtual points ledger ships in Sprint 2.
export function RewardsScreen() {
  return (
    <ScreenContainer style={styles.container}>
      <Text style={styles.heading}>Rewards</Text>
      <Card>
        <Text style={styles.pointsLabel}>Virtual Points Balance</Text>
        <Text style={styles.pointsValue}>0 pts</Text>
        <Text style={styles.note}>
          Points are earned by playing contests and predictions — they're for fun and leaderboard
          bragging rights only, and can't be redeemed for cash.
        </Text>
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg },
  heading: { ...typography.h2, color: colors.text, marginBottom: spacing.md },
  pointsLabel: { ...typography.label, color: colors.textMuted },
  pointsValue: { ...typography.h1, color: colors.primary, marginTop: spacing.xs },
  note: { ...typography.caption, color: colors.textMuted, marginTop: spacing.md },
});
