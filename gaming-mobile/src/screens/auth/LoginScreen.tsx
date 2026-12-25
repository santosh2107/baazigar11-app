import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ScreenContainer } from '../../components/ScreenContainer';
import { TextField } from '../../components/TextField';
import { Button } from '../../components/Button';
import { colors } from '../../theme/colors';
import { spacing, typography } from '../../theme/spacing';
import { requestOtp } from '../../api/auth';
import type { AuthStackParamList } from '../../navigation/AuthNavigator';

type Props = { navigation: NativeStackNavigationProp<AuthStackParamList, 'Login'> };

export function LoginScreen({ navigation }: Props) {
  const [mobileNumber, setMobileNumber] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isValid = /^[6-9]\d{9}$/.test(mobileNumber);

  const handleContinue = async () => {
    if (!isValid) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const result = await requestOtp(mobileNumber);
      navigation.navigate('OtpVerification', { mobileNumber, devOtp: result.devOtp });
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer style={styles.container} keyboardAware>
      <View style={styles.hero}>
        <Text style={styles.icon}>🏏</Text>
        <Text style={styles.title}>Welcome to Baazigar11</Text>
        <Text style={styles.subtitle}>Play fantasy cricket & predict matches — free, for fun.</Text>
      </View>

      <View style={styles.form}>
        <TextField
          label="Mobile Number"
          placeholder="98765 43210"
          keyboardType="number-pad"
          maxLength={10}
          value={mobileNumber}
          onChangeText={(text) => setMobileNumber(text.replace(/[^0-9]/g, ''))}
          error={error ?? undefined}
        />
        <Button title="Continue" onPress={handleContinue} loading={loading} disabled={!isValid} />
        <Text style={styles.terms}>
          By continuing, you agree this app is free-to-play and uses non-redeemable virtual points only.
        </Text>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.xl },
  hero: { alignItems: 'center', marginTop: spacing.xxl },
  icon: { fontSize: 48, marginBottom: spacing.md },
  title: { ...typography.h2, color: colors.text, textAlign: 'center' },
  subtitle: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  form: { gap: spacing.sm },
  terms: { ...typography.caption, color: colors.textMuted, textAlign: 'center', marginTop: spacing.sm },
});
