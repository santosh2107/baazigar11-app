import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MainTabNavigator } from './MainTabNavigator';
import { MatchDetailsScreen } from '../screens/home/MatchDetailsScreen';
import { MatchLeaderboardScreen } from '../screens/leaderboard/MatchLeaderboardScreen';
import { MyTeamScreen } from '../screens/team/MyTeamScreen';
import { TeamEditorScreen } from '../screens/team/TeamEditorScreen';
import { PredictScreen } from '../screens/PredictScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { HelpSupportScreen } from '../screens/HelpSupportScreen';
import { EditNameScreen } from '../screens/EditNameScreen';
import { LegalScreen } from '../screens/LegalScreen';
import { LEGAL, type LegalPage } from '../content/legal';

export type MainStackParamList = {
  Tabs: undefined;
  MatchDetails: { matchId: number };
  TeamEditor: { matchId: number };
  MyTeam: { matchId: number };
  MatchLeaderboard: { matchId: number };
  Predict: { matchId: number };
  Notifications: undefined;
  Settings: undefined;
  HelpSupport: undefined;
  EditName: undefined;
  Legal: { page: LegalPage };
};

const Stack = createNativeStackNavigator<MainStackParamList>();

export function MainNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Tabs" component={MainTabNavigator} options={{ headerShown: false }} />
      <Stack.Screen name="MatchDetails" component={MatchDetailsScreen} options={{ title: 'Match Details' }} />
      <Stack.Screen name="TeamEditor" component={TeamEditorScreen} options={{ title: 'Pick 11 Players' }} />
      <Stack.Screen name="MyTeam" component={MyTeamScreen} options={{ title: 'My Team' }} />
      <Stack.Screen name="MatchLeaderboard" component={MatchLeaderboardScreen} options={{ title: 'Leaderboard' }} />
      <Stack.Screen name="Predict" component={PredictScreen} options={{ title: 'Predict' }} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'Notifications' }} />
      <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings' }} />
      <Stack.Screen name="HelpSupport" component={HelpSupportScreen} options={{ title: 'Help & Support' }} />
      <Stack.Screen name="EditName" component={EditNameScreen} options={{ title: 'Edit Name' }} />
      <Stack.Screen
        name="Legal"
        component={LegalScreen}
        options={({ route }) => ({ title: LEGAL[route.params.page].title })}
      />
    </Stack.Navigator>
  );
}
