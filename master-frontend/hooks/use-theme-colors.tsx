import React, { createContext, useContext, useEffect, useState } from 'react';
import { Appearance, ColorSchemeName } from 'react-native';
import { LightSensor } from 'expo-sensors';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors } from '../constants/Colors';

const DARK_MODE_THRESHOLD = 15;

export type ThemePreference = 'light' | 'dark' | 'system' | 'auto';

type ThemeContextData = {
  isDark: boolean;
  colors: typeof Colors.light;
  themePreference: ThemePreference;
  setThemePreference: (pref: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextData>({
  isDark: false,
  colors: Colors.light,
  themePreference: 'system',
  setThemePreference: () => {},
});

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>('system');
  const [systemColorScheme, setSystemColorScheme] = useState<ColorSchemeName>(Appearance.getColorScheme());
  const [sensorIsDark, setSensorIsDark] = useState(systemColorScheme === 'dark');


  useEffect(() => {
    const loadPref = async () => {
      try {
        const saved = await AsyncStorage.getItem('master_theme_pref');
        if (saved) setThemePreferenceState(saved as ThemePreference);
      } catch (e) {
        console.error("Erro ao carregar tema", e);
      }
    };
    loadPref();
  }, []);


  const setThemePreference = async (pref: ThemePreference) => {
    setThemePreferenceState(pref);
    await AsyncStorage.setItem('master_theme_pref', pref);
  };


  useEffect(() => {
    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemColorScheme(colorScheme);
    });
    return () => subscription.remove();
  }, []);


  useEffect(() => {
    let subscription: any;

    const startSensor = async () => {
      const isAvailable = await LightSensor.isAvailableAsync();
      if (isAvailable) {
        LightSensor.setUpdateInterval(1000);
        subscription = LightSensor.addListener(({ illuminance }) => {
          setSensorIsDark((prev) => {
            if (illuminance < DARK_MODE_THRESHOLD && !prev) return true;
            if (illuminance >= DARK_MODE_THRESHOLD && prev) return false;
            return prev;
          });
        });
      }
    };

    if (themePreference === 'auto') {
      startSensor();
    } else if (subscription) {
      subscription.remove();
    }

    return () => {
      if (subscription) subscription.remove();
    };
  }, [themePreference]);


  let isDark = false;
  if (themePreference === 'light') isDark = false;
  else if (themePreference === 'dark') isDark = true;
  else if (themePreference === 'system') isDark = systemColorScheme === 'dark';
  else if (themePreference === 'auto') isDark = sensorIsDark;

  const themeColors = isDark ? Colors.dark : Colors.light;

  return (
    <ThemeContext.Provider value={{ isDark, colors: themeColors, themePreference, setThemePreference }}>
      {children}
    </ThemeContext.Provider>
  );
};

export function useThemeColors() {
  const context = useContext(ThemeContext);
  return context.colors;
}

export function useThemeConfig() {
  const context = useContext(ThemeContext);
  return {
    isDark: context.isDark,
    themePreference: context.themePreference,
    setThemePreference: context.setThemePreference,
  };
}