import React from 'react';
import { Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { HomeScreen } from '../screens/home/HomeScreen';
import { MyGamesScreen } from '../screens/MyGamesScreen';
import { RewardsScreen } from '../screens/RewardsScreen';
import { LeaderboardScreen } from '../screens/leaderboard/LeaderboardScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { colors } from '../theme/colors';

export type MainTabParamList = {
  Home: undefined;
  MyGames: undefined;
  Rewards: undefined;
  Leaderboard: undefined;
  Profile: undefined;
};

const TAB_ICONS: Record<keyof MainTabParamList, string> = {
  Home: '🏠',
  MyGames: '🎮',
  Rewards: '🎁',
  Leaderboard: '🏆',
  Profile: '👤',
};

const Tab = createBottomTabNavigator<MainTabParamList>();

export function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarIcon: () => <Text style={{ fontSize: 18 }}>{TAB_ICONS[route.name as keyof MainTabParamList]}</Text>,
      })}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="MyGames" component={MyGamesScreen} options={{ title: 'My Games' }} />
      <Tab.Screen name="Rewards" component={RewardsScreen} />
      <Tab.Screen name="Leaderboard" component={LeaderboardScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen as any} />
    </Tab.Navigator>
  );
}
