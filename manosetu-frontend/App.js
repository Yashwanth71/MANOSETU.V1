import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

import { getUserId, getOnboardingStatus, saveUserId } from './src/storage/secureStore';
import { AuthService } from './src/services/authService';
import { ThemeProvider, useTheme } from './src/theme';

import OnboardingScreen from './src/screens/OnboardingScreen';
import HomeStack from './src/navigation/HomeStack';
import ChatScreen from './src/screens/ChatScreen';
import CommunityScreen from './src/screens/CommunityScreen';
import TherapyScreen from './src/screens/TherapyScreen';
import ProfileScreen from './src/screens/ProfileScreen';

const Tab = createBottomTabNavigator();

const TAB_ICONS = {
  Home: { focused: 'home', idle: 'home-outline' },
  'Manas AI': { focused: 'chatbubbles', idle: 'chatbubbles-outline' },
  Community: { focused: 'people', idle: 'people-outline' },
  Therapy: { focused: 'heart', idle: 'heart-outline' },
  Profile: { focused: 'person', idle: 'person-outline' },
};

function AppShell() {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createSplashStyles(theme), [theme]);

  const [isBooting, setIsBooting] = useState(true);
  const [bootError, setBootError] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [navKey, setNavKey] = useState(0);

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
          console.warn('Auth backend unavailable, using local guest session.', authError?.message);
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

  const handleSessionReset = useCallback(
    async ({ wipeProfile }) => {
      setIsAuthenticated(false);
      setNeedsOnboarding(!!wipeProfile);
      setNavKey((k) => k + 1);
      await bootSequence();
    },
    [bootSequence]
  );

  const navTheme = useMemo(
    () => ({
      ...(isDark ? DarkTheme : DefaultTheme),
      colors: {
        ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
        background: theme.background.app,
        card: theme.background.surface,
        text: theme.text.primary,
        border: theme.border.subtle,
        primary: theme.brand.primary,
      },
    }),
    [isDark, theme]
  );

  if (isBooting) {
    return (
      <View style={styles.splashContainer}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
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
        <StatusBar style={isDark ? 'light' : 'dark'} />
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
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <OnboardingScreen onComplete={() => setNeedsOnboarding(false)} />
      </>
    );
  }

  return (
    <NavigationContainer key={navKey} theme={navTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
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
        {/*
          Primary nav keeps Community (Amaha peer path), not Explore.
          Explore / Library already exists in the ManoSetu product version and
          lives nested under Home — see HomeStack → Explore.
        */}
        <Tab.Screen name="Home" component={HomeStack} />
        <Tab.Screen name="Manas AI" component={ChatScreen} />
        <Tab.Screen name="Community" component={CommunityScreen} />
        <Tab.Screen name="Therapy" component={TherapyScreen} />
        <Tab.Screen name="Profile">
          {() => <ProfileScreen onSessionReset={handleSessionReset} />}
        </Tab.Screen>
      </Tab.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppShell />
    </ThemeProvider>
  );
}

function createSplashStyles(theme) {
  return StyleSheet.create({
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
      backgroundColor: theme.isDark ? theme.colors.blue[900] : theme.colors.blue[100],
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
      color: theme.text.onPrimary,
      fontWeight: '700',
      fontSize: 16,
    },
  });
}
