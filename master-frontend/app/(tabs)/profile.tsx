import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { apiFetch } from "@/services/api";

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const [userName, setUserName] = useState("");
  const [income, setIncome] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    const name = await SecureStore.getItemAsync("master_user_name");
    const storedIncome = await SecureStore.getItemAsync("master_user_income");
    
    if (name) setUserName(name);
    if (storedIncome) setIncome(storedIncome);
  };

  const handleSaveIncome = async () => {
    if (!income.trim()) return;
    setIsLoading(true);

    try {
      const incomeValue = parseFloat(income.replace(",", "."));
      
      const response = await apiFetch("/users/onboarding", {
        method: "PUT",
        body: JSON.stringify({
          monthlyIncome: incomeValue,
          primaryGoal: "CONTROL_SPEND"
        }),
      });

      if (!response.ok) {
        throw new Error("Falha ao atualizar perfil");
      }

      await SecureStore.setItemAsync("master_user_income", incomeValue.toString());
      setIsEditing(false);
    } catch (error) {
      console.error(error);
      Alert.alert("Erro", "Não foi possível atualizar a renda.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    await SecureStore.deleteItemAsync("master_jwt_token");
    await SecureStore.deleteItemAsync("master_user_name");
    await SecureStore.deleteItemAsync("master_user_income");
    router.replace("/login");
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#0D0D0D",
        paddingTop: Math.max(insets.top, 40),
      }}
    >
      <View className="px-6 pb-6">
        <Text className="text-[32px] font-bold tracking-tight text-[#E5E5EA]">
          Perfil
        </Text>
      </View>

      <View className="px-6 mt-4">
        
        
        <View className="mb-8 flex-row items-center">
          <View className="h-16 w-16 items-center justify-center rounded-full border border-[#2C2C2E] bg-[#1C1C1E]">
            <Feather name="user" size={24} color="#00D6BA" />
          </View>
          <View className="ml-4">
            <Text className="text-[13px] font-medium text-[#636366]">
              Conta MASTER
            </Text>
            <Text className="text-[20px] font-bold text-[#E5E5EA]">
              {userName || "Usuário"}
            </Text>
          </View>
        </View>

        
        <View className="mb-8 rounded-[24px] border border-[#2C2C2E] bg-[#1C1C1E] p-5">
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-[16px] font-bold text-[#E5E5EA]">
              Renda Mensal
            </Text>
            <TouchableOpacity 
              onPress={() => isEditing ? handleSaveIncome() : setIsEditing(true)}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#00D6BA" />
              ) : (
                <Text className="font-bold text-[#00D6BA]">
                  {isEditing ? "Salvar" : "Editar"}
                </Text>
              )}
            </TouchableOpacity>
          </View>

          <View className="flex-row items-center border-b border-[#2C2C2E] pb-2">
            <Text className="mr-2 text-[18px] font-bold text-[#636366]">R$</Text>
            <TextInput
              className={`flex-1 text-[20px] font-bold ${
                isEditing ? "text-[#E5E5EA]" : "text-[#636366]"
              }`}
              keyboardType="numeric"
              value={income}
              onChangeText={setIncome}
              editable={isEditing}
            />
          </View>
          
          {isEditing && (
            <Text className="mt-3 text-[12px] text-[#636366]">
              A atualização da renda irá recalcular automaticamente os seus limites na aba de Orçamentos (50/30/20).
            </Text>
          )}
        </View>

        
        <TouchableOpacity
          onPress={handleLogout}
          className="flex-row items-center justify-center rounded-2xl border border-[#FF453A]/20 bg-[#FF453A]/10 p-4"
        >
          <Feather name="log-out" size={18} color="#FF453A" />
          <Text className="ml-2 font-bold text-[#FF453A]">Sair da Conta</Text>
        </TouchableOpacity>
        
      </View>
    </View>
  );
}