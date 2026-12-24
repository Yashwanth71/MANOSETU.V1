import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ChatScreen from '../screens/ChatScreen';
import BreathingPracticeScreen from '../screens/BreathingPracticeScreen';
import { nestedStackScreenOptions } from './stackOptions';

const Stack = createNativeStackNavigator();

/**
 * Manas owns chat + in-tab breathing tools so "Try" from a tool card
 * returns to the conversation instead of dumping users on Home.
 */
export default function ManasStack() {
  return (
    <Stack.Navigator screenOptions={nestedStackScreenOptions}>
      <Stack.Screen name="ManasMain" component={ChatScreen} />
      <Stack.Screen name="BreathingPractice" component={BreathingPracticeScreen} />
    </Stack.Navigator>
  );
}
