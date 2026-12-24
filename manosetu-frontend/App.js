import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, ActivityIndicator, StyleSheet, Text, TouchableOpacity, Platform, Easing } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
  StackActions,
} from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

import {
  getUserId,
  getOnboardingStatus,
  saveUserId,
  saveSessionMode,
} from './src/storage/secureStore';
import { AuthService } from './src/services/authService';
import { ThemeProvider, useTheme, fontFamily } from './src/theme';

import OnboardingScreen from './src/screens/OnboardingScreen';
import HomeStack from './src/navigation/HomeStack';
import ProfileStack from './src/navigation/ProfileStack';
import ManasStack from './src/navigation/ManasStack';
import CommunityScreen from './src/screens/CommunityScreen';
import TherapyScreen from './src/screens/TherapyScreen';
import HomeTabIcon from './src/components/ui/HomeTabIcon';
import { iosLiquidGlassTabBar } from './src/components/ui/LiquidGlassTabBar';

const Tab = createBottomTabNavigator();

const TAB_ICONS = {
  Manas: { focused: 'chatbubbles', idle: 'chatbubbles-outline' },
  Community: { focused: 'people', idle: 'people-outline' },
  Therapy: { focused: 'heart', idle: 'heart-outline' },
  Profile: { focused: 'person', idle: 'person-outline' },
};

/**
 * Safer alternative to popToTopOnBlur: only pop nested stacks that actually
 * have history. Avoids React Navigation's "POP_TO_TOP was not handled" warning
 * when the nested stack is already on its root screen.
 */
function nestedPopToTopIfNeeded(navigation, route) {
  const state = navigation.getState();
  const tabRoute = state?.routes?.find((r) => r.key === route.key);
  const nested = tabRoute?.state;
  if (!nested || typeof nested.index !== 'number' || nested.index <= 0) {
    return;
  }
  navigation.dispatch({
    ...StackActions.popToTop(),
    target: nested.key,
  });
}

function AppShell() {
  const { theme, isDark, fontsReady } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createSplashStyles(theme), [theme]);

  const [isBooting, setIsBooting] = useState(true);
  const [bootError, setBootError] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [navKey, setNavKey] = useState(0);

  const bootSequence = useCallback(async ({ skipRemoteAuth = false } = {}) => {
    setIsBooting(true);
    setBootError(null);
    try {
      const existingUserId = await getUserId();

      if (existingUserId) {
        setIsAuthenticated(true);
      } else {
        if (!skipRemoteAuth) {
          try {
            await AuthService.initializeAnonymousSession({ timeoutMs: 2500 });
          } catch {
            const guestId = `guest-${Date.now()}`;
            await saveUserId(guestId);
            await saveSessionMode('offline');
          }
        } else {
          const guestId = `guest-${Date.now()}`;
          await saveUserId(guestId);
          await saveSessionMode('offline');
        }
        setIsAuthenticated(true);
      }

      const onboarded = await getOnboardingStatus();
      setNeedsOnboarding(onboarded !== 'true');
    } catch (error) {
      console.warn('Boot recovery needed:', error?.message);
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
      await bootSequence({ skipRemoteAuth: true });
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

  const tabBarBottomPadding = Platform.OS === 'web' ? 8 : Math.max(insets.bottom, 8);
  const tabBarHeight = 64 + tabBarBottomPadding;

  if (isBooting || !fontsReady) {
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
        <TouchableOpacity style={styles.retryBtn} onPress={() => bootSequence()}>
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
        // Keep visited tabs mounted so returning to Home does not remount
        // the screen and flash its loading state.
        detachInactiveScreens={false}
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarHideOnKeyboard: true,
          // Crossfade in place. A horizontal shift moves the scene and reads as a jump.
          animation: 'fade',
          transitionSpec: {
            animation: 'timing',
            config: {
              duration: 180,
              easing: Easing.out(Easing.cubic),
            },
          },
          sceneStyle: {
            backgroundColor: theme.background.app,
          },
          tabBarActiveTintColor: theme.brand.primary,
          tabBarInactiveTintColor: theme.text.muted,
          tabBarStyle: {
            backgroundColor: theme.background.surface,
            borderTopColor: theme.border.subtle,
            borderTopWidth: 1,
            height: tabBarHeight,
            paddingTop: 6,
            paddingBottom: tabBarBottomPadding,
          },
          ...(iosLiquidGlassTabBar(theme, isDark, tabBarHeight, tabBarBottomPadding) || {}),
          tabBarItemStyle: {
            paddingVertical: 0,
            justifyContent: 'center',
          },
          tabBarIconStyle: {
            width: 44,
            height: 28,
          },
          tabBarLabelStyle: {
            fontFamily: fontFamily.medium,
            fontSize: 11,
            lineHeight: 14,
            marginTop: 2,
          },
          tabBarIcon: ({ focused, color }) => {
            if (route.name === 'Home') {
              return <HomeTabIcon focused={focused} color={color} />;
            }
            const icons = TAB_ICONS[route.name] || { focused: 'ellipse', idle: 'ellipse-outline' };
            return (
              <Ionicons
                name={focused ? icons.focused : icons.idle}
                size={21}
                color={color}
              />
            );
          },
        })}
      >
        <Tab.Screen
          name="Home"
          listeners={({ navigation, route }) => ({
            blur: () => nestedPopToTopIfNeeded(navigation, route),
          })}
        >
          {() => <HomeStack onSessionReset={handleSessionReset} />}
        </Tab.Screen>
        <Tab.Screen
          name="Manas"
          component={ManasStack}
          listeners={({ navigation, route }) => ({
            blur: () => nestedPopToTopIfNeeded(navigation, route),
          })}
        />
        <Tab.Screen name="Community" component={CommunityScreen} />
        <Tab.Screen name="Therapy" component={TherapyScreen} />
        <Tab.Screen
          name="Profile"
          listeners={({ navigation, route }) => ({
            blur: () => nestedPopToTopIfNeeded(navigation, route),
          })}
        >
          {() => <ProfileStack onSessionReset={handleSessionReset} />}
        </Tab.Screen>
      </Tab.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppShell />
      </ThemeProvider>
    </SafeAreaProvider>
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
      fontFamily: fontFamily.bold,
      fontSize: 34,
      color: theme.brand.primary,
      letterSpacing: -0.5,
    },
    splashText: {
      marginTop: 10,
      fontFamily: fontFamily.medium,
      fontSize: 15,
      color: theme.text.secondary,
    },
    errorText: {
      marginTop: 16,
      fontFamily: fontFamily.regular,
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
      borderRadius: theme.radius.xl,
    },
    retryText: {
      fontFamily: fontFamily.bold,
      color: theme.text.onPrimary,
      fontSize: 16,
    },
  });
}
