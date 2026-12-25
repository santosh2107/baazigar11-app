import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { colors } from '../theme/colors';
import { radii, spacing, typography } from '../theme/spacing';

interface Props<T extends string> {
  options: readonly T[];
  selected: T;
  onSelect: (option: T) => void;
  style?: ViewStyle;
}

/** Switches between a few views of the same screen. */
export function Segments<T extends string>({ options, selected, onSelect, style }: Props<T>) {
  return (
    <View style={[styles.container, style]}>
      {options.map((option) => (
        <TouchableOpacity
          key={option}
          accessibilityRole="button"
          accessibilityState={{ selected: option === selected }}
          style={[styles.option, option === selected && styles.optionSelected]}
          onPress={() => onSelect(option)}>
          <Text style={[styles.text, option === selected && styles.textSelected]}>{option}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', backgroundColor: colors.surfaceMuted, borderRadius: radii.pill, padding: 4 },
  option: { flex: 1, paddingVertical: spacing.sm, alignItems: 'center', borderRadius: radii.pill },
  optionSelected: { backgroundColor: colors.surface },
  text: { ...typography.bodyBold, color: colors.textMuted },
  textSelected: { color: colors.primary },
});
