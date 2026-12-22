import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenContainer } from '../components/ScreenContainer';
import { LEGAL } from '../content/legal';
import type { MainStackParamList } from '../navigation/MainNavigator';
import { colors } from '../theme/colors';
import { spacing, typography } from '../theme/spacing';

type Props = NativeStackScreenProps<MainStackParamList, 'Legal'>;

/** Terms of Use or Privacy Policy. */
export function LegalScreen({ route }: Props) {
  const { sections } = LEGAL[route.params.page];
  return (
    <ScreenContainer edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.draft}>Draft text. The final version will be added before launch.</Text>
        {sections.map((section) => (
          <Text key={section.heading} style={styles.section}>
            <Text style={styles.heading}>
              {section.heading}
              {'\n'}
            </Text>
            <Text style={styles.body}>{section.body}</Text>
          </Text>
        ))}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg },
  draft: { ...typography.caption, color: colors.textMuted, fontStyle: 'italic', marginBottom: spacing.md },
  section: { marginBottom: spacing.lg },
  heading: { ...typography.bodyBold, color: colors.text },
  body: { ...typography.body, color: colors.textMuted },
});
