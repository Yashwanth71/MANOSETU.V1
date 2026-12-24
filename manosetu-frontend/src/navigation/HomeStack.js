import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../screens/HomeScreen';
import ExploreScreen from '../screens/ExploreScreen';
import BreathingPracticeScreen from '../screens/BreathingPracticeScreen';

const Stack = createNativeStackNavigator();

/**
 * Home owns Explore + breathing practice as nested routes — not bottom tabs.
 * Community remains the peer primary tab.
 */
export default function HomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="HomeMain" component={HomeScreen} />
      <Stack.Screen name="Explore" component={ExploreScreen} />
      <Stack.Screen name="BreathingPractice" component={BreathingPracticeScreen} />
    </Stack.Navigator>
  );
}
