import React from 'react';
import { View, TouchableOpacity, Text } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';


const routeIcons: Record<string, keyof typeof Feather.glyphMap> = {
  index: 'home',
  reports: 'pie-chart',
  budgets: 'target',
  profile: 'user',
};

export function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  
  const bottomPadding = insets.bottom > 0 ? insets.bottom : 16;
  const BAR_HEIGHT = 65;

  return (
    <View 
      className="flex-row bg-[#1C1C1E] border-t border-[#2C2C2E] items-center absolute bottom-0 left-0 right-0 shadow-2xl shadow-black"
      style={{
        height: BAR_HEIGHT + bottomPadding,
        paddingBottom: bottomPadding,
        paddingHorizontal: 8,
      }}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label = options.title !== undefined ? options.title : route.name;
        const isFocused = state.index === index;
        const iconName = routeIcons[route.name] || 'circle';

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        
        if (index < 2) {
          return (
            <TouchableOpacity key={route.key} onPress={onPress} className="flex-1 items-center justify-center h-full">
              <Feather name={iconName} color={isFocused ? '#00D6BA' : '#636366'} size={22} />
              <Text className={`text-[10px] mt-1.5 font-semibold ${isFocused ? 'text-[#00D6BA]' : 'text-[#636366]'}`}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        }
        return null;
      })}

      <View className="items-center justify-center mx-2" style={{ marginTop: -35 }}>
        <TouchableOpacity
          onPress={() => router.push('/new-transaction')}
          activeOpacity={0.8}
          className="bg-[#00D6BA] w-16 h-16 rounded-full items-center justify-center border-[6px] border-[#0D0D0D] shadow-lg shadow-[#00D6BA]/30"
          hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
        >
          <Feather name="plus" color="#0D0D0D" size={32} strokeWidth={3} />
        </TouchableOpacity>
        <View className="h-5" />
      </View>

      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label = options.title !== undefined ? options.title : route.name;
        const isFocused = state.index === index;
        const iconName = routeIcons[route.name] || 'circle';

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        
        if (index >= 2) {
          return (
            <TouchableOpacity key={route.key} onPress={onPress} className="flex-1 items-center justify-center h-full">
              <Feather name={iconName} color={isFocused ? '#00D6BA' : '#636366'} size={22} />
              <Text className={`text-[10px] mt-1.5 font-semibold ${isFocused ? 'text-[#00D6BA]' : 'text-[#636366]'}`}>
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