import React, { useEffect, useState } from "react";
import { Tabs, router } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import * as SecureStore from "expo-secure-store";
import { CustomTabBar } from "../../components/layout/CustomTabBar";

export default function TabLayout() {
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    async function checkAuth() {
      const token = await SecureStore.getItemAsync("master_jwt_token");
      
      if (!token) {
        router.replace("/login");
      } else {
        setIsChecking(false);
      }
    }

    checkAuth();
  }, []);

  if (isChecking) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0D0D0D', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#00D6BA" />
      </View>
    );
  }

  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: '#0D0D0D' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="reports" options={{ title: 'Relatórios' }} />
      <Tabs.Screen name="budgets" options={{ title: 'Orçamentos' }} />
      <Tabs.Screen name="profile" options={{ title: 'Perfil' }} />

    </Tabs>
  );
}