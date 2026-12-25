import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button } from '../components/Button';
import { ScreenContainer } from '../components/ScreenContainer';
import { TextField } from '../components/TextField';
import { updateName } from '../api/profile';
import type { MainStackParamList } from '../navigation/MainNavigator';
import { useAuthStore } from '../store/authStore';
import { colors } from '../theme/colors';
import { spacing, typography } from '../theme/spacing';
import { saveProblem } from '../utils/errors';
import { NAME_MAX, NAME_MIN, checkName } from '../utils/name';

type Props = NativeStackScreenProps<MainStackParamList, 'EditName'>;

export function EditNameScreen({ navigation }: Props) {
  const profile = useAuthStore((s) => s.profile);
  const setProfile = useAuthStore((s) => s.setProfile);
  const [name, setName] = useState(profile?.fullName ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const check = checkName(name);
    if (check.error !== undefined) {
      setError(check.error);
      return;
    }
    setError(null);
    setSaving(true);
    try {
      setProfile(await updateName(check.name));
      navigation.goBack();
    } catch (err) {
      setError(saveProblem(err));
      setSaving(false);
    }
  };

  return (
    <ScreenContainer style={styles.container} edges={['bottom']} keyboardAware>
      <TextField
        label="Your name"
        placeholder="Your name"
        value={name}
        onChangeText={(text) => {
          setName(text);
          setError(null);
        }}
        autoFocus
        autoCapitalize="words"
        maxLength={NAME_MAX + 20}
        returnKeyType="done"
        onSubmitEditing={save}
        error={error ?? undefined}
      />
      <Text style={styles.hint}>
        {NAME_MIN} to {NAME_MAX} characters. Other players see this name on leaderboards.
      </Text>
      <Button title="Save" onPress={save} loading={saving} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg },
  hint: { ...typography.caption, color: colors.textMuted, marginBottom: spacing.lg },
});
