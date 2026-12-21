import React from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { ScreenContainer } from '../components/ScreenContainer';
import { Card } from '../components/Card';
import { colors } from '../theme/colors';
import { spacing, typography } from '../theme/spacing';

const FAQS = [
  {
    q: 'Is this app real-money gambling?',
    a: 'No. Baazigar11 is free-to-play and uses non-redeemable virtual points only.',
  },
  { q: 'How do I verify my mobile number?', a: 'Enter your number on the login screen and verify the OTP sent to it.' },
  {
    q: 'I didn’t receive an OTP, what do I do?',
    a: 'Tap "Resend OTP" on the verification screen, or contact support below.',
  },
];

export function HelpSupportScreen() {
  return (
    <ScreenContainer style={styles.container}>
      <Text style={styles.heading}>Help & Support</Text>

      <Card>
        {FAQS.map((item) => (
          <Text key={item.q} style={styles.faqBlock}>
            <Text style={styles.faqQuestion}>
              {item.q}
              {'\n'}
            </Text>
            <Text style={styles.faqAnswer}>{item.a}</Text>
          </Text>
        ))}
      </Card>

      <TouchableOpacity style={styles.contactButton} onPress={() => Linking.openURL('mailto:support@baazigar11.dev')}>
        <Text style={styles.contactText}>Email support@baazigar11.dev</Text>
      </TouchableOpacity>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg },
  heading: { ...typography.h2, color: colors.text, marginBottom: spacing.md },
  faqBlock: { marginBottom: spacing.md },
  faqQuestion: { ...typography.bodyBold, color: colors.text },
  faqAnswer: { ...typography.body, color: colors.textMuted },
  contactButton: { marginTop: spacing.lg, alignItems: 'center' },
  contactText: { ...typography.bodyBold, color: colors.primary },
});
