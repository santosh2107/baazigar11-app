import React, { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { ScreenContainer } from '../components/ScreenContainer';
import { Card } from '../components/Card';
import { colors } from '../theme/colors';
import { spacing, typography } from '../theme/spacing';

export function SettingsScreen() {
  const [pushEnabled, setPushEnabled] = useState(true);
  const [emailUpdates, setEmailUpdates] = useState(false);

  return (
    <ScreenContainer style={styles.container}>
      <Text style={styles.heading}>Settings</Text>
      <Card>
        <View style={styles.row}>
          <Text style={styles.label}>Push notifications</Text>
          <Switch value={pushEnabled} onValueChange={setPushEnabled} trackColor={{ true: colors.primary }} />
        </View>
        <View style={[styles.row, styles.rowBorder]}>
          <Text style={styles.label}>Email updates</Text>
          <Switch value={emailUpdates} onValueChange={setEmailUpdates} trackColor={{ true: colors.primary }} />
        </View>
      </Card>
      <Text style={styles.note}>Preferences are stored locally in Sprint 1 — syncing to the backend ships next.</Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg },
  heading: { ...typography.h2, color: colors.text, marginBottom: spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.sm },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: spacing.sm },
  label: { ...typography.body, color: colors.text },
  note: { ...typography.caption, color: colors.textMuted, marginTop: spacing.md },
});
