import React from 'react';
import { StyleProp, TextStyle } from 'react-native';
import { Countdown } from './Countdown';

interface Props {
  startTimeUtc: string;
  onEnd: () => void;
  style?: StyleProp<TextStyle>;
}

export function StartCountdown({ startTimeUtc, onEnd, style }: Props) {
  return <Countdown to={startTimeUtc} label="Starts in" endLabel="Starting now" onEnd={onEnd} style={style} />;
}
