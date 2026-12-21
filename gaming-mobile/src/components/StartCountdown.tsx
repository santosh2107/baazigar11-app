import React, { useEffect } from 'react';
import { StyleProp, Text, TextStyle } from 'react-native';
import { useCountdown } from '../hooks/useCountdown';

interface Props {
  startTimeUtc: string;
  /** Called once when the countdown ends. The server decides when a match is live, so ask it again. */
  onEnd: () => void;
  style?: StyleProp<TextStyle>;
}

export function StartCountdown({ startTimeUtc, onEnd, style }: Props) {
  const countdown = useCountdown(startTimeUtc);
  const ended = countdown === 'now';

  useEffect(() => {
    if (ended) onEnd();
  }, [ended, onEnd]);

  return <Text style={style}>{ended ? 'Starting now' : `Starts in ${countdown}`}</Text>;
}
