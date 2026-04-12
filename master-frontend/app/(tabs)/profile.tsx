import React from "react";
import { View, Text, TouchableOpacity, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();

  const handleLogout = () => {
    Alert.alert(
      "Sair do MASTER",
      "Tem certeza que deseja sair da sua conta?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sair",
          style: "destructive",
          onPress: async () => {
            
            await SecureStore.deleteItemAsync("master_jwt_token");
            
            
            router.replace("/login");
          },
        },
      ]
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#0D0D0D", paddingTop: insets.top + 20, paddingHorizontal: 24 }}>
      <Text className="text-[#E5E5EA] text-[28px] font-bold tracking-tight mb-8">
        Perfil
      </Text>

      <View className="bg-[#1C1C1E] rounded-3xl p-6 items-center border border-[#2C2C2E] mb-6">
        <View className="w-20 h-20 bg-[#00D6BA]/20 rounded-full items-center justify-center mb-4">
          <Feather name="user" size={32} color="#00D6BA" />
        </View>
        <Text className="text-[#E5E5EA] text-[20px] font-bold">Minha Conta</Text>
        <Text className="text-[#636366] text-[14px] mt-1">Sessão ativa no MASTER</Text>
      </View>

      <TouchableOpacity
        onPress={handleLogout}
        activeOpacity={0.8}
        className="flex-row items-center justify-center bg-[#FF453A]/10 border border-[#FF453A]/30 h-14 rounded-2xl"
      >
        <Feather name="log-out" size={20} color="#FF453A" />
        <Text className="text-[#FF453A] text-[16px] font-bold ml-2">
          Sair do Aplicativo
        </Text>
      </TouchableOpacity>
    </View>
  );
}