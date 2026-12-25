import React from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '../theme/spacing';
import { Button } from './Button';
import { EmptyState } from './EmptyState';

interface Props {
  title: string;
  onRetry: () => void;
  retrying?: boolean;
}

/** Fills a screen that has nothing to show because loading failed. */
export function LoadFailed({ title, onRetry, retrying }: Props) {
  return (
    <View style={styles.container}>
      <EmptyState title={title} description="Check your internet connection and try again." />
      <Button title="Try again" onPress={onRetry} loading={retrying} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: spacing.lg },
});
