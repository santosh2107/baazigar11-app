import React from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LeaderboardView } from '../../components/LeaderboardView';
import { ScreenContainer } from '../../components/ScreenContainer';
import type { MainStackParamList } from '../../navigation/MainNavigator';

/** The leaderboard of one match, opened from Match Details. */
export function MatchLeaderboardScreen({ route }: NativeStackScreenProps<MainStackParamList, 'MatchLeaderboard'>) {
  return (
    <ScreenContainer edges={['bottom']}>
      <LeaderboardView matchId={route.params.matchId} />
    </ScreenContainer>
  );
}
