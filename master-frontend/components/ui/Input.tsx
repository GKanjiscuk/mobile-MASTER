import React, { useState } from 'react';
import { View, Text, TextInput, TextInputProps, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';

interface InputProps extends TextInputProps {
  label: string;
  iconName: keyof typeof Feather.glyphMap;
  isPassword?: boolean;
}

export function Input({ label, iconName, isPassword = false, ...rest }: InputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(!isPassword);

  return (
    <View className="w-full mb-4">
      <Text className="text-text-muted text-[10px] font-semibold tracking-[1px] mb-1 uppercase">
        {label}
      </Text>

      <View 
        className={`flex-row items-center bg-surface border rounded-2xl px-4 h-14 gap-3 shadow-sm ${
          isFocused ? "border-primary" : "border-border"
        }`}
      >
        <Feather 
          name={iconName} 
          size={20} 
          className={isFocused ? "text-primary" : "text-text-muted"} 
        />

        <TextInput
          className="flex-1 text-text-main text-[15px] h-full"
          placeholderTextColor="#8E8E93"
          secureTextEntry={isPassword && !isPasswordVisible}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          {...rest} 
        />
        
        {isPassword && (
          <TouchableOpacity 
            onPress={() => setIsPasswordVisible(!isPasswordVisible)}
            className="p-2 -mr-2"
            hitSlop={15}
          >
            <Feather 
              name={isPasswordVisible ? "eye-off" : "eye"} 
              size={20} 
              className="text-text-muted" 
            />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}