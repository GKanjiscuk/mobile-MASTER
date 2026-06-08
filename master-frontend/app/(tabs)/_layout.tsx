import React, { useEffect, useState } from "react";
import { Tabs, router } from "expo-router";
import { ActivityIndicator, View, StyleSheet } from "react-native";
import * as SecureStore from "expo-secure-store";
import { CustomTabBar } from "../../components/layout/CustomTabBar";
import { useThemeColors } from "../../hooks/use-theme-colors"; 
import { useShakeToOpen } from "../../hooks/use-shake"; 

export default function TabLayout() {
  const [isChecking, setIsChecking] = useState(true);
  const colors = useThemeColors(); 

  
  useShakeToOpen();

  useEffect(() => {
    async function checkAuth() {
      const token = await SecureStore.getItemAsync("master_jwt_token");
      if (!token) {
        router.replace("/login");
      }
      
      setIsChecking(false);
    }
    checkAuth();
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* 1. O Tabs SEMPRE é renderizado. O Contexto do Expo Router fica intacto! */}
      <Tabs
        tabBar={(props) => <CustomTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: colors.background }, 
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Home' }} />
        <Tabs.Screen name="reports" options={{ title: 'Relatórios' }} />
        <Tabs.Screen name="budgets" options={{ title: 'Orçamentos' }} />
        <Tabs.Screen name="profile" options={{ title: 'Perfil' }} />
      </Tabs>

      {isChecking && (
        <View 
          style={[
            StyleSheet.absoluteFillObject, 
            { 
              backgroundColor: colors.background, 
              justifyContent: 'center', 
              alignItems: 'center',
              zIndex: 999 
            }
          ]}
        >
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      )}
    </View>
  );
}