import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ProfileScreen from '../screens/ProfileScreen';
import SettingsScreen from '../screens/SettingsScreen';
import JournalScreen from '../screens/JournalScreen';
import MoodCheckInScreen from '../screens/MoodCheckInScreen';
import BreathingPracticeScreen from '../screens/BreathingPracticeScreen';
import { nestedStackScreenOptions } from './stackOptions';

const Stack = createNativeStackNavigator();

/**
 * Profile owns its dedicated Settings screen plus quick routes into Journal and MoodCheckIn.
 */
export default function ProfileStack({ onSessionReset }) {
  return (
    <Stack.Navigator screenOptions={nestedStackScreenOptions}>
      <Stack.Screen name="ProfileMain" component={ProfileScreen} />
      <Stack.Screen name="Settings">
        {(props) => <SettingsScreen {...props} onSessionReset={onSessionReset} />}
      </Stack.Screen>
      <Stack.Screen name="Journal" component={JournalScreen} />
      <Stack.Screen name="MoodCheckIn" component={MoodCheckInScreen} />
      <Stack.Screen name="BreathingPractice" component={BreathingPracticeScreen} />
    </Stack.Navigator>
  );
}
