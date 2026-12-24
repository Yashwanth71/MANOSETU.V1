import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { createTheme } from './colors';
import { createTypography } from './typography';
import { getThemeMode, saveThemeMode } from '../storage/secureStore';

const ThemeContext = createContext({
  theme: createTheme('light'),
  mode: 'light',
  isDark: false,
  fontsLoaded: false,
  fontsReady: false,
  setMode: () => {},
  toggleDark: () => {},
});

export function ThemeProvider({ children }) {
  const [mode, setModeState] = useState('light');
  const [ready, setReady] = useState(false);

  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_700Bold,
  });
  const [fontWaitExpired, setFontWaitExpired] = useState(false);

  useEffect(() => {
    if (fontError) {
      console.warn('Plus Jakarta Sans failed to load; continuing with system fonts.', fontError?.message);
    }
  }, [fontError]);

  useEffect(() => {
    if (fontsLoaded || fontError) return undefined;
    const timer = setTimeout(() => setFontWaitExpired(true), 4000);
    return () => clearTimeout(timer);
  }, [fontsLoaded, fontError]);

  const fontsReady = fontsLoaded || Boolean(fontError) || fontWaitExpired;

  useEffect(() => {
    let mounted = true;
    (async () => {
      const saved = await getThemeMode();
      if (mounted && (saved === 'dark' || saved === 'light')) {
        setModeState(saved);
      }
      if (mounted) setReady(true);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const setMode = useCallback(async (next) => {
    const value = next === 'dark' ? 'dark' : 'light';
    setModeState(value);
    await saveThemeMode(value);
  }, []);

  const toggleDark = useCallback(async () => {
    await setMode(mode === 'dark' ? 'light' : 'dark');
  }, [mode, setMode]);

  const theme = useMemo(() => {
    const base = createTheme(mode);
    return {
      ...base,
      typography: createTypography(base),
    };
  }, [mode]);

  const value = useMemo(
    () => ({
      theme,
      mode,
      isDark: mode === 'dark',
      fontsLoaded,
      fontsReady,
      setMode,
      toggleDark,
      ready,
    }),
    [theme, mode, fontsLoaded, fontsReady, setMode, toggleDark, ready]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
