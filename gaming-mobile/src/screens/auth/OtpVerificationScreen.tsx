import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { TextField } from '../../components/TextField';
import { Button } from '../../components/Button';
import { colors } from '../../theme/colors';
import { spacing, typography } from '../../theme/spacing';
import { verifyOtp, fetchProfile, requestOtp } from '../../api/auth';
import { useAuthStore } from '../../store/authStore';
import type { AuthStackParamList } from '../../navigation/AuthNavigator';

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParamList, 'OtpVerification'>;
  route: RouteProp<AuthStackParamList, 'OtpVerification'>;
};

export function OtpVerificationScreen({ route }: Props) {
  const { mobileNumber, devOtp } = route.params;
  const [otp, setOtp] = useState(devOtp ?? '');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const setTokens = useAuthStore((s) => s.setTokens);
  const setProfile = useAuthStore((s) => s.setProfile);

  const handleVerify = async () => {
    if (otp.length < 4) {
      setError('Enter the OTP sent to your mobile number.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const tokens = await verifyOtp(mobileNumber, otp, fullName || undefined);
      setTokens(tokens.accessToken, tokens.refreshToken);
      const profile = await fetchProfile();
      setProfile(profile);
      // Navigation to Main happens automatically via RootNavigator reacting to auth state.
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Invalid or expired OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      await requestOtp(mobileNumber);
    } finally {
      setResending(false);
    }
  };

  return (
    <ScreenContainer style={styles.container} keyboardAware>
      <View>
        <Text style={styles.title}>Verify your number</Text>
        <Text style={styles.subtitle}>We've sent a code to +91 {mobileNumber}</Text>
        {devOtp && <Text style={styles.devHint}>Dev mode: OTP is pre-filled ({devOtp}).</Text>}
      </View>

      <View style={styles.form}>
        <TextField
          label="OTP"
          placeholder="••••••"
          keyboardType="number-pad"
          maxLength={6}
          value={otp}
          onChangeText={setOtp}
          error={error ?? undefined}
        />
        <TextField label="Full Name (optional)" placeholder="Your name" value={fullName} onChangeText={setFullName} />

        <Button title="Verify & Continue" onPress={handleVerify} loading={loading} />
        <Button title="Resend OTP" onPress={handleResend} loading={resending} variant="ghost" />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.xl },
  title: { ...typography.h2, color: colors.text },
  subtitle: { ...typography.body, color: colors.textMuted, marginTop: spacing.xs },
  devHint: { ...typography.caption, color: colors.accent, marginTop: spacing.sm },
  form: { gap: spacing.sm },
});
