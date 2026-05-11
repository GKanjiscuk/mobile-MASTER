import React from 'react';
import { TouchableOpacity, Text, TouchableOpacityProps, ActivityIndicator } from 'react-native';
import { useThemeColors } from '../../hooks/use-theme-colors';

interface ButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: 'primary' | 'text';
  isLoading?: boolean;
}

export function Button({ title, variant = 'primary', isLoading, ...rest }: ButtonProps) {
  const isPrimary = variant === 'primary';
  const colors = useThemeColors();

  return (
    <TouchableOpacity
      className={`w-full h-14 rounded-xl items-center justify-center flex-row shadow-sm ${
        isPrimary ? 'bg-primary' : 'bg-transparent'
      }`}
      activeOpacity={0.7}
      disabled={isLoading}
      {...rest}
    >
      {isLoading ? (
        <ActivityIndicator color={isPrimary ? '#FFFFFF' : colors.primary} />
      ) : (
        <Text
          className={`font-bold text-lg ${
            isPrimary ? 'text-white' : 'text-primary'
          }`}
        >
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
}