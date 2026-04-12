import "@/global.css";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      
      <Stack.Screen 
        name="new-transaction" 
        options={{ 
          presentation: 'modal', 
          animation: 'slide_from_bottom',
        }} 
      />
      <Stack.Screen 
        name="new-category" 
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }} 
      />
    </Stack>
  );
}