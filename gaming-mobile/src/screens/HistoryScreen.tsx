import React from 'react';
import { ScreenContainer } from '../components/ScreenContainer';
import { EmptyState } from '../components/EmptyState';

// Sprint 1 placeholder — past-contest history ships alongside the fantasy/prediction engines.
export function HistoryScreen() {
  return (
    <ScreenContainer>
      <EmptyState icon="📜" title="No history yet" description="Completed contests and predictions will appear here." />
    </ScreenContainer>
  );
}
