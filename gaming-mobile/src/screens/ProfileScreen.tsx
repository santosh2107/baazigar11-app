import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ScreenContainer } from '../components/ScreenContainer';
import { Card } from '../components/Card';
import { colors } from '../theme/colors';
import { radii, spacing, typography } from '../theme/spacing';
import { useAuthStore } from '../store/authStore';
import { logout as logoutRequest } from '../api/auth';
import type { MainStackParamList } from '../navigation/MainNavigator';

type Props = { navigation: NativeStackNavigationProp<MainStackParamList, 'Tabs'> };

const MENU_ITEMS: { label: string; icon: string; screen: keyof MainStackParamList }[] = [
  { label: 'Notifications', icon: '🔔', screen: 'Notifications' },
  { label: 'Settings', icon: '⚙️', screen: 'Settings' },
  { label: 'Help & Support', icon: '🆘', screen: 'HelpSupport' },
];

export function ProfileScreen({ navigation }: Props) {
  const profile = useAuthStore((s) => s.profile);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const doLogout = useAuthStore((s) => s.logout);

  const handleLogout = async () => {
    if (refreshToken) {
      try {
        await logoutRequest(refreshToken);
      } catch {
        // Already logging the user out locally regardless of API result.
      }
    }
    doLogout();
  };

  return (
    <ScreenContainer style={styles.container}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{(profile?.fullName ?? 'P').charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={styles.name}>{profile?.fullName ?? 'Player'}</Text>
        <Text style={styles.mobile}>+91 {profile?.mobileNumber}</Text>
      </View>

      <Card style={styles.menuCard}>
        {MENU_ITEMS.map((item, index) => (
          <TouchableOpacity
            key={item.screen}
            style={[styles.menuItem, index < MENU_ITEMS.length - 1 && styles.menuItemBorder]}
            onPress={() => navigation.navigate(item.screen as any)}>
            <Text style={styles.menuIcon}>{item.icon}</Text>
            <Text style={styles.menuLabel}>{item.label}</Text>
            <Text style={styles.menuChevron}>›</Text>
          </TouchableOpacity>
        ))}
      </Card>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Log out</Text>
      </TouchableOpacity>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg },
  header: { alignItems: 'center', marginBottom: spacing.lg },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  avatarText: { ...typography.h1, color: colors.textInverse },
  name: { ...typography.h3, color: colors.text },
  mobile: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
  menuCard: { padding: 0 },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.sm },
  menuItemBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  menuIcon: { fontSize: 18 },
  menuLabel: { ...typography.body, color: colors.text, flex: 1 },
  menuChevron: { ...typography.h3, color: colors.textMuted },
  logoutButton: {
    marginTop: spacing.lg,
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  logoutText: { ...typography.bodyBold, color: colors.danger },
});
