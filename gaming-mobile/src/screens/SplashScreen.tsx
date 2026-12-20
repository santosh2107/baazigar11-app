import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { spacing, typography } from '../theme/spacing';

export function SplashScreen({ onFinished }: { onFinished: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onFinished, 1200);
    return () => clearTimeout(timer);
  }, [onFinished]);

  return (
    <View style={styles.container}>
      <Text style={styles.icon}>🏏</Text>
      <Text style={styles.title}>Baazigar11</Text>
      <Text style={styles.subtitle}>Fantasy Cricket & Match Prediction</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' },
  icon: { fontSize: 56, marginBottom: spacing.md },
  title: { ...typography.h1, color: colors.textInverse },
  subtitle: { ...typography.body, color: 'rgba(248,250,252,0.7)', marginTop: spacing.xs },
});
