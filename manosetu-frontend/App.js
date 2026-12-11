import React, { useCallback, useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

import { getUserId, getOnboardingStatus } from './src/storage/secureStore';
import { AuthService } from './src/services/authService';
import { theme } from './src/theme';

import OnboardingScreen from './src/screens/OnboardingScreen';
import HomeScreen from './src/screens/HomeScreen';
import ChatScreen from './src/screens/ChatScreen';
import CommunityScreen from './src/screens/CommunityScreen';
import TherapyScreen from './src/screens/TherapyScreen';

const Tab = createBottomTabNavigator();

const TAB_ICONS = {
  Home: { focused: 'home', idle: 'home-outline' },
  'Manas AI': { focused: 'chatbubbles', idle: 'chatbubbles-outline' },
  Community: { focused: 'people', idle: 'people-outline' },
  Therapy: { focused: 'heart', idle: 'heart-outline' },
};

export default function App() {
  const [isBooting, setIsBooting] = useState(true);
  const [bootError, setBootError] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  const bootSequence = useCallback(async () => {
    setIsBooting(true);
    setBootError(null);
    try {
      const existingUserId = await getUserId();

      if (existingUserId) {
        console.log('✅ Session found in memory:', existingUserId);
        setIsAuthenticated(true);
      } else {
        console.log('⚠️ No session found. Reaching out to FastAPI backend...');
        try {
          await AuthService.initializeAnonymousSession();
          console.log('✅ New anonymous session created and saved.');
        } catch (authError) {
          // Offline-friendly: continue with a local guest id so UX still loads
          console.warn('Auth backend unavailable, using local guest session.', authError?.message);
          const { saveUserId } = await import('./src/storage/secureStore');
          const guestId = `guest-${Date.now()}`;
          await saveUserId(guestId);
        }
        setIsAuthenticated(true);
      }

      const onboarded = await getOnboardingStatus();
      setNeedsOnboarding(onboarded !== 'true');
    } catch (error) {
      console.error('🚨 Critical Boot Error.', error);
      setBootError('We could not wake ManoSetu. Check your connection and try again.');
    } finally {
      setIsBooting(false);
    }
  }, []);

  useEffect(() => {
    bootSequence();
  }, [bootSequence]);

  if (isBooting) {
    return (
      <View style={styles.splashContainer}>
        <StatusBar style="dark" />
        <View style={styles.splashOrbOuter}>
          <View style={styles.splashOrbInner} />
        </View>
        <Text style={styles.splashBrand}>ManoSetu</Text>
        <Text style={styles.splashText}>Waking up your calm space…</Text>
        <ActivityIndicator size="small" color={theme.brand.primary} style={{ marginTop: 20 }} />
      </View>
    );
  }

  if (bootError) {
    return (
      <View style={styles.splashContainer}>
        <StatusBar style="dark" />
        <Text style={styles.splashBrand}>ManoSetu</Text>
        <Text style={styles.errorText}>{bootError}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={bootSequence}>
          <Text style={styles.retryText}>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (isAuthenticated && needsOnboarding) {
    return (
      <>
        <StatusBar style="dark" />
        <OnboardingScreen onComplete={() => setNeedsOnboarding(false)} />
      </>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: theme.brand.primary,
          tabBarInactiveTintColor: theme.text.muted,
          tabBarStyle: {
            backgroundColor: theme.background.surface,
            borderTopColor: theme.border.subtle,
            paddingTop: 4,
            height: 62,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
            marginBottom: 6,
          },
          tabBarIcon: ({ focused, color, size }) => {
            const icons = TAB_ICONS[route.name] || { focused: 'ellipse', idle: 'ellipse-outline' };
            return (
              <Ionicons
                name={focused ? icons.focused : icons.idle}
                size={size}
                color={color}
              />
            );
          },
        })}
      >
        <Tab.Screen name="Home" component={HomeScreen} />
        <Tab.Screen name="Manas AI" component={ChatScreen} />
        <Tab.Screen name="Community" component={CommunityScreen} />
        <Tab.Screen name="Therapy" component={TherapyScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.background.app,
    paddingHorizontal: 32,
  },
  splashOrbOuter: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: theme.colors.blue[100],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  splashOrbInner: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: theme.brand.primary,
  },
  splashBrand: {
    fontSize: 34,
    fontWeight: '700',
    color: theme.brand.primary,
    letterSpacing: -0.5,
  },
  splashText: {
    marginTop: 10,
    fontSize: 15,
    color: theme.text.secondary,
    fontWeight: '500',
  },
  errorText: {
    marginTop: 16,
    fontSize: 15,
    color: theme.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  retryBtn: {
    marginTop: 24,
    backgroundColor: theme.brand.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
  },
  retryText: {
    color: theme.text.inverse,
    fontWeight: '700',
    fontSize: 16,
  },
});
