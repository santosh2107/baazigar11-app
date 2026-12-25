// Opens a screen without a phone, and reads or taps what is on it.
import React from 'react';
import { Text, TextInput, TouchableOpacity } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import type { Match } from '../src/types/cricket';

const HOUR = 3600_000;
let screen: ReactTestRenderer.ReactTestRenderer;

export const open = (element: React.ReactElement) =>
  act(async () => {
    screen = ReactTestRenderer.create(element);
  });

export const close = () => act(() => screen.unmount());

const textsIn = (node: ReactTestRenderer.ReactTestInstance) =>
  node.findAllByType(Text).map((item) => [item.props.children].flat().join(''));

/** Everything on the screen, one line per text. */
export const text = () => textsIn(screen.root).join('\n');

/** The button, card or option with this text or accessibility label. */
export function button(label: string) {
  const found = screen.root
    .findAllByType(TouchableOpacity)
    .find((node) => node.props.accessibilityLabel === label || textsIn(node).includes(label));
  if (!found) throw new Error(`"${label}" is not on the screen:\n${text()}`);
  return found;
}

export const tap = (label: string) =>
  act(async () => {
    const { disabled, onPress } = button(label).props;
    if (disabled) throw new Error(`"${label}" is disabled`);
    onPress();
  });

/** India vs Australia, starting in 50.5 hours. */
export const match = (values: Partial<Match> = {}): Match => ({
  id: 1,
  title: 'India vs Australia',
  format: 'T20',
  teamA: { id: 1, name: 'India', shortName: 'IND' },
  teamB: { id: 2, name: 'Australia', shortName: 'AUS' },
  startTimeUtc: new Date(Date.now() + 50.5 * HOUR).toISOString(),
  status: 'Upcoming',
  scoreSummary: null,
  venue: 'Mumbai',
  tossWinnerId: null,
  noToss: false,
  winnerId: null,
  noWinner: false,
  isFinal: false,
  updatedAtUtc: new Date().toISOString(),
  squadsReady: true,
  ...values,
});

/** The text field on the screen. */
export const field = () => screen.root.findByType(TextInput);

/** Types into the text field, replacing what was there. */
export const type = (value: string) =>
  act(async () => {
    field().props.onChangeText(value);
  });
