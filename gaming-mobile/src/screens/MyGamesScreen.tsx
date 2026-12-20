import React from 'react';
import { ScreenContainer } from '../components/ScreenContainer';
import { EmptyState } from '../components/EmptyState';

// Sprint 1 placeholder — the fantasy team / prediction entry engine ships in Sprint 2.
export function MyGamesScreen() {
  return (
    <ScreenContainer>
      <EmptyState
        icon="🎮"
        title="No games joined yet"
        description="Your fantasy teams and match predictions will show up here once contests go live."
      />
    </ScreenContainer>
  );
}
