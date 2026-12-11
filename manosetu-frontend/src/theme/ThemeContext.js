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
  setMode: () => {},
  toggleDark: () => {},
});

export function ThemeProvider({ children }) {
  const [mode, setModeState] = useState('light');
  const [ready, setReady] = useState(false);

  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_700Bold,
  });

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
      setMode,
      toggleDark,
      ready,
    }),
    [theme, mode, fontsLoaded, setMode, toggleDark, ready]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
