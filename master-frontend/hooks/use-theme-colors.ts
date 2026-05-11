import { useColorScheme } from 'nativewind';

export function useThemeColors() {
  const { colorScheme } = useColorScheme();
  // const isDark = colorScheme === 'dark';
  const isDark = false;

  return {
    primary: isDark ? '#00D6BA' : '#00B39B',
    danger: isDark ? '#FF453A' : '#FF3B30',
    textMain: isDark ? '#E5E5EA' : '#000000',
    textMuted: isDark ? '#636366' : '#8E8E93',
    background: isDark ? '#0D0D0D' : '#F8F9FB',
    surface: isDark ? '#1C1C1E' : '#FFFFFF',
    border: isDark ? '#2C2C2E' : '#E9EDF1',
    success: isDark ? '#32D74B' : '#34C759',
  };
}