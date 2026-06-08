import { Feather } from '@expo/vector-icons';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeColors } from '../../hooks/use-theme-colors';
import { getStyles } from '../../styles/custom-tab-bar.styles';

const routeIcons: Record<string, keyof typeof Feather.glyphMap> = {
  index: 'home',
  reports: 'pie-chart',
  budgets: 'target',
  profile: 'user',
};

export function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors(); 
  
  const bottomPadding = insets.bottom > 0 ? insets.bottom : 16;
  const BAR_HEIGHT = 65;

  const styles = useMemo(() => getStyles(colors, bottomPadding, BAR_HEIGHT), [colors, bottomPadding, BAR_HEIGHT]);

  return (
    <View style={styles.tabBarContainer}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label = options.title !== undefined ? options.title : route.name;
        const isFocused = state.index === index;
        const iconName = routeIcons[route.name] || 'circle';

        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!isFocused && !event.defaultPrevented) navigation.navigate(route.name);
        };
        
        if (index < 2) {
          return (
            <TouchableOpacity key={route.key} onPress={onPress} style={styles.tabItem}>
              <Feather name={iconName} color={isFocused ? colors.primary : colors.textMuted} size={22} />
              <Text style={[styles.tabLabel, { color: isFocused ? colors.primary : colors.textMuted }]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        }
        return null;
      })}

      <View style={styles.centerButtonContainer}>
        <TouchableOpacity
          onPress={() => router.push('/new-transaction')}
          activeOpacity={0.8}
          style={styles.centerButton}
          hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
        >
          <Feather name="plus" color="#FFFFFF" size={32} strokeWidth={3} />
        </TouchableOpacity>
        <View style={styles.centerButtonSpacer} />
      </View>

      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label = options.title !== undefined ? options.title : route.name;
        const isFocused = state.index === index;
        const iconName = routeIcons[route.name] || 'circle';

        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!isFocused && !event.defaultPrevented) navigation.navigate(route.name);
        };
        
        if (index >= 2) {
          return (
            <TouchableOpacity key={route.key} onPress={onPress} style={styles.tabItem}>
              <Feather name={iconName} color={isFocused ? colors.primary : colors.textMuted} size={22} />
              <Text style={[styles.tabLabel, { color: isFocused ? colors.primary : colors.textMuted }]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        }
        return null;
      })}
    </View>
  );
}