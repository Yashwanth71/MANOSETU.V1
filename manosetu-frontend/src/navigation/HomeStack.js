import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../screens/HomeScreen';
import ExploreScreen from '../screens/ExploreScreen';

const Stack = createNativeStackNavigator();

/**
 * Home owns Explore as a nested route — not a bottom tab.
 * Decision: Community wins the primary tab slot (Amaha); Explore stays in-product
 * as the ManoSetu Library/Resources path from Home.
 */
export default function HomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="HomeMain" component={HomeScreen} />
      <Stack.Screen name="Explore" component={ExploreScreen} />
    </Stack.Navigator>
  );
}
