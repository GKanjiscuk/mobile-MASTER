import React, { useMemo } from 'react';
import { TouchableOpacity, Text, TouchableOpacityProps, ActivityIndicator, StyleSheet } from 'react-native';
import { useThemeColors } from '../../hooks/use-theme-colors';

interface ButtonProps extends TouchableOpacityProps { title: string; variant?: 'primary' | 'text'; isLoading?: boolean; }

export function Button({ title, variant = 'primary', isLoading, ...rest }: ButtonProps) {
  const isPrimary = variant === 'primary';
  const colors = useThemeColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <TouchableOpacity
      style={[styles.container, isPrimary ? styles.bgPrimary : styles.bgTransparent]}
      activeOpacity={0.7}
      disabled={isLoading}
      {...rest}
    >
      {isLoading ? (
        <ActivityIndicator color={isPrimary ? '#FFFFFF' : colors.primary} />
      ) : (
        <Text style={[styles.text, isPrimary ? styles.textWhite : styles.textPrimary]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: { width: '100%', height: 56, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 2 },
  bgPrimary: { backgroundColor: colors.primary },
  bgTransparent: { backgroundColor: 'transparent', shadowOpacity: 0, elevation: 0 },
  text: { fontWeight: 'bold', fontSize: 18 },
  textWhite: { color: '#FFFFFF' },
  textPrimary: { color: colors.primary },
});