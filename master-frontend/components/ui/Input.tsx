import React, { useState, useMemo } from 'react';
import { View, Text, TextInput, TextInputProps, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useThemeColors } from '../../hooks/use-theme-colors';

interface InputProps extends TextInputProps { label: string; iconName: keyof typeof Feather.glyphMap; isPassword?: boolean; }

export function Input({ label, iconName, isPassword = false, ...rest }: InputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(!isPassword);
  const colors = useThemeColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputContainer, isFocused ? styles.inputFocused : styles.inputBlurred]}>
        <Feather name={iconName} size={20} color={isFocused ? colors.primary : colors.textMuted} />
        <TextInput
          style={styles.input}
          placeholderTextColor="#8E8E93"
          secureTextEntry={isPassword && !isPasswordVisible}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          {...rest} 
        />
        {isPassword && (
          <TouchableOpacity onPress={() => setIsPasswordVisible(!isPasswordVisible)} style={styles.eyeButton} hitSlop={15}>
            <Feather name={isPasswordVisible ? "eye-off" : "eye"} size={20} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: { width: '100%', marginBottom: 16 },
  label: { color: colors.textMuted, fontSize: 10, fontWeight: '600', letterSpacing: 1, marginBottom: 4, textTransform: 'uppercase' },
  inputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, height: 56, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 2 },
  inputFocused: { borderColor: colors.primary },
  inputBlurred: { borderColor: colors.border },
  input: { flex: 1, color: colors.textMain, fontSize: 15, height: '100%', marginLeft: 12 },
  eyeButton: { padding: 8, marginRight: -8 },
});