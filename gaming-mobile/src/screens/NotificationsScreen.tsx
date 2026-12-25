import React from 'react';
import { ScreenContainer } from '../components/ScreenContainer';
import { EmptyState } from '../components/EmptyState';

// Sprint 1 placeholder — real-time push wires into the backend's NotificationHub (SignalR) later.
export function NotificationsScreen() {
  return (
    <ScreenContainer>
      <EmptyState
        icon="🔔"
        title="No notifications yet"
        description="Match reminders and contest updates will show up here."
      />
    </ScreenContainer>
  );
}
