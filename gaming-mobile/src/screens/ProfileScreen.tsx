import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ScreenContainer } from '../components/ScreenContainer';
import { Card } from '../components/Card';
import { colors } from '../theme/colors';
import { radii, spacing, typography } from '../theme/spacing';
import { useAuthStore } from '../store/authStore';
import { fetchProfile, logout as logoutRequest } from '../api/auth';
import { deleteAccount, fetchMyPoints } from '../api/profile';
import { useScreenData } from '../hooks/useScreenData';
import { saveProblem } from '../utils/errors';
import { formatPoints } from '../utils/points';
import type { MainStackParamList } from '../navigation/MainNavigator';

type Props = { navigation: NativeStackNavigationProp<MainStackParamList, 'Tabs'> };

type MenuItem = { label: string; icon: string; open: (navigation: Props['navigation']) => void };

const MENU_ITEMS: MenuItem[] = [
  { label: 'Help & Support', icon: '🆘', open: (n) => n.navigate('HelpSupport') },
  { label: 'Terms of Use', icon: '📄', open: (n) => n.navigate('Legal', { page: 'terms' }) },
  { label: 'Privacy Policy', icon: '🔒', open: (n) => n.navigate('Legal', { page: 'privacy' }) },
  { label: 'Notifications', icon: '🔔', open: (n) => n.navigate('Notifications') },
  { label: 'Settings', icon: '⚙️', open: (n) => n.navigate('Settings') },
];

/**
 * Loads the points, and the name from the server too, as it may have been changed on another phone.
 * If only the name fails to load, the saved one stays.
 */
async function loadPointsAndName() {
  const [points] = await Promise.all([
    fetchMyPoints(),
    fetchProfile().then(
      (fresh) => {
        const { profile, setProfile } = useAuthStore.getState();
        if (profile?.id === fresh.id) setProfile(fresh); // not after a log-out or for another account
      },
      () => {},
    ),
  ]);
  return points;
}

export function ProfileScreen({ navigation }: Props) {
  const profile = useAuthStore((s) => s.profile);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const doLogout = useAuthStore((s) => s.logout);
  const points = useScreenData(loadPointsAndName);
  const [deleting, setDeleting] = useState(false);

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

  const removeAccount = async () => {
    setDeleting(true);
    try {
      await deleteAccount();
      doLogout();
    } catch (error) {
      setDeleting(false);
      Alert.alert("Couldn't delete your account", saveProblem(error));
    }
  };

  const confirmDelete = () =>
    Alert.alert(
      'Delete your account?',
      'Your name, mobile number and email will be removed, and you will be logged out. ' +
        'Your past teams stay on leaderboards as "Deleted player". This can\'t be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: removeAccount },
      ],
    );

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(profile?.fullName ?? 'P').charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={styles.name}>{profile?.fullName ?? 'Player'}</Text>
          <Text style={styles.mobile}>+91 {profile?.mobileNumber}</Text>
          <TouchableOpacity style={styles.editName} onPress={() => navigation.navigate('EditName')}>
            <Text style={styles.editNameText}>✏️ Edit name</Text>
          </TouchableOpacity>
        </View>

        <Card style={styles.pointsCard}>
          <Text style={styles.pointsLabel}>Total points</Text>
          {points.data ? (
            <>
              <Text style={styles.pointsTotal}>{formatPoints(points.data.totalPoints)}</Text>
              <View style={styles.pointsSplit}>
                <Text style={styles.pointsPart}>🏏 Fantasy {formatPoints(points.data.fantasyPoints)}</Text>
                <Text style={styles.pointsPart}>🎯 Predictions {points.data.predictionPoints}</Text>
              </View>
              <Text style={styles.pointsNote}>Fantasy points count once a match's points are final.</Text>
            </>
          ) : points.failed ? (
            <TouchableOpacity onPress={points.refresh} disabled={points.refreshing}>
              <Text style={styles.pointsError}>Couldn't load your points. Tap to try again.</Text>
            </TouchableOpacity>
          ) : (
            <Text style={styles.pointsTotal}>…</Text>
          )}
        </Card>

        <Card style={styles.menuCard}>
          {MENU_ITEMS.map((item, index) => (
            <TouchableOpacity
              key={item.label}
              style={[styles.menuItem, index < MENU_ITEMS.length - 1 && styles.menuItemBorder]}
              onPress={() => item.open(navigation)}>
              <Text style={styles.menuIcon}>{item.icon}</Text>
              <Text style={styles.menuLabel}>{item.label}</Text>
              <Text style={styles.menuChevron}>›</Text>
            </TouchableOpacity>
          ))}
        </Card>

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Log out</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.deleteButton} onPress={confirmDelete} disabled={deleting}>
          <Text style={styles.deleteText}>{deleting ? 'Deleting your account…' : 'Delete account'}</Text>
        </TouchableOpacity>
      </ScrollView>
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
  editName: { marginTop: spacing.sm, paddingVertical: spacing.xs, paddingHorizontal: spacing.md },
  editNameText: { ...typography.bodyBold, color: colors.primary },
  pointsCard: { alignItems: 'center', marginBottom: spacing.md },
  pointsLabel: { ...typography.label, color: colors.textMuted },
  pointsTotal: { ...typography.h1, color: colors.text, marginVertical: spacing.xs },
  pointsSplit: { flexDirection: 'row', gap: spacing.lg },
  pointsPart: { ...typography.body, color: colors.text },
  pointsNote: { ...typography.caption, color: colors.textMuted, marginTop: spacing.sm, textAlign: 'center' },
  pointsError: { ...typography.body, color: colors.danger, marginTop: spacing.xs, textAlign: 'center' },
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
  deleteButton: { marginTop: spacing.md, alignItems: 'center', padding: spacing.sm },
  deleteText: { ...typography.caption, color: colors.textMuted, textDecorationLine: 'underline' },
});
