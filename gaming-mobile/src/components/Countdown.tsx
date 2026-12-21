import React, { useEffect } from 'react';
import { StyleProp, Text, TextStyle } from 'react-native';
import { useCountdown } from '../hooks/useCountdown';

interface Props {
  to: string;
  /** Comes before the time left, such as "Starts in". */
  label: string;
  endLabel: string;
  /** Called once when the countdown ends. The server decides what has changed, so ask it again. */
  onEnd: () => void;
  style?: StyleProp<TextStyle>;
}

export function Countdown({ to, label, endLabel, onEnd, style }: Props) {
  const timeLeft = useCountdown(to);
  const ended = timeLeft === 'now';

  useEffect(() => {
    if (ended) onEnd();
  }, [ended, onEnd]);

  return <Text style={style}>{ended ? endLabel : `${label} ${timeLeft}`}</Text>;
}
