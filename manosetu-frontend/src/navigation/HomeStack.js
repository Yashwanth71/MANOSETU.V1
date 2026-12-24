import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../screens/HomeScreen';
import ExploreScreen from '../screens/ExploreScreen';
import BreathingPracticeScreen from '../screens/BreathingPracticeScreen';
import MoodCheckInScreen from '../screens/MoodCheckInScreen';
import JournalScreen from '../screens/JournalScreen';
import SettingsScreen from '../screens/SettingsScreen';
import { nestedStackScreenOptions } from './stackOptions';

const Stack = createNativeStackNavigator();

/**
 * Home owns MoodCheckIn, Journal, Explore, BreathingPractice, and Settings as nested routes.
 */
export default function HomeStack({ onSessionReset }) {
  return (
    <Stack.Navigator screenOptions={nestedStackScreenOptions}>
      <Stack.Screen name="HomeMain" component={HomeScreen} />
      <Stack.Screen name="MoodCheckIn" component={MoodCheckInScreen} />
      <Stack.Screen name="Journal" component={JournalScreen} />
      <Stack.Screen name="Explore" component={ExploreScreen} />
      <Stack.Screen name="BreathingPractice" component={BreathingPracticeScreen} />
      <Stack.Screen name="Settings">
        {(props) => <SettingsScreen {...props} onSessionReset={onSessionReset} />}
      </Stack.Screen>
    </Stack.Navigator>
  );
}
