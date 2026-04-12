import React from 'react';
import { TouchableOpacity, Text, TouchableOpacityProps, ActivityIndicator } from 'react-native';

interface ButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: 'primary' | 'text';
  isLoading?: boolean;
}

export function Button({ title, variant = 'primary', isLoading, ...rest }: ButtonProps) {
  const isPrimary = variant === 'primary';

  return (
    <TouchableOpacity
      className={`w-full h-14 rounded-xl items-center justify-center flex-row ${
        isPrimary ? 'bg-[#00D6BA]' : 'bg-transparent'
      }`}
      activeOpacity={0.7}
      disabled={isLoading}
      {...rest}
    >
      {isLoading ? (
        <ActivityIndicator color={isPrimary ? '#0D0D0D' : '#00D6BA'} />
      ) : (
        <Text
          className={`font-bold text-lg ${
            isPrimary ? 'text-[#0D0D0D]' : 'text-[#00D6BA]'
          }`}
        >
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
}