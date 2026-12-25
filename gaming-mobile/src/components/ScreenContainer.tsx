import React, { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';

interface Props extends PropsWithChildren {
  style?: ViewStyle;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  /** For screens with text fields: keeps the fields and buttons above the open keyboard. */
  keyboardAware?: boolean;
}

export function ScreenContainer({ children, style, edges = ['top', 'bottom'], keyboardAware = false }: Props) {
  return (
    <SafeAreaView style={styles.safeArea} edges={edges}>
      {keyboardAware ? (
        // The app draws edge-to-edge, so Android no longer resizes the window for the keyboard.
        <KeyboardAvoidingView style={styles.container} behavior="padding">
          <ScrollView contentContainerStyle={[styles.scrollContent, style]} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      ) : (
        <View style={[styles.container, style]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { flexGrow: 1 },
});
