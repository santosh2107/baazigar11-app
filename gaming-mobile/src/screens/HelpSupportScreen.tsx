import React from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Text } from 'react-native';
import { Button } from '../components/Button';
import { ScreenContainer } from '../components/ScreenContainer';
import { Card } from '../components/Card';
import { SUPPORT_EMAIL, supportEmailLink, supportWhatsAppLink } from '../config/support';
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

/** Opens the link, or says what to do instead when the phone has no app for it. */
async function openLink(url: string, failTitle: string) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert(failTitle, `Please email us at ${SUPPORT_EMAIL}.`);
  }
}

export function HelpSupportScreen() {
  return (
    <ScreenContainer edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container}>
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

        <Text style={styles.contactHeading}>Still need help?</Text>
        <Button
          title="💬 Chat on WhatsApp"
          onPress={() => openLink(supportWhatsAppLink(), "Couldn't open WhatsApp")}
          style={styles.contactButton}
        />
        <Button
          title={`✉️ Email ${SUPPORT_EMAIL}`}
          variant="secondary"
          onPress={() => openLink(supportEmailLink(), "Couldn't open an email app")}
          style={styles.contactButton}
        />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg },
  heading: { ...typography.h2, color: colors.text, marginBottom: spacing.md },
  faqBlock: { marginBottom: spacing.md },
  faqQuestion: { ...typography.bodyBold, color: colors.text },
  faqAnswer: { ...typography.body, color: colors.textMuted },
  contactHeading: { ...typography.bodyBold, color: colors.text, marginTop: spacing.lg, marginBottom: spacing.sm },
  contactButton: { marginBottom: spacing.sm },
});
