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
      <Text className="text-[#636366] text-[10px] font-semibold tracking-[1px] mb-1 uppercase">
        {label}
      </Text>

      <View 
        className={`flex-row items-center bg-[#1C1C1E] border rounded-2xl px-4 h-14 gap-3 ${
          isFocused ? "border-[#00D6BA]" : "border-[#2C2C2E]"
        }`}
      >
        <Feather 
          name={iconName} 
          size={20} 
          color={isFocused ? "#00D6BA" : "#4A4A4E"} 
        />

        <TextInput
          className="flex-1 text-[#E5E5EA] text-[15px] h-full"
          placeholderTextColor="#636366"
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
              color="#636366" 
            />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}