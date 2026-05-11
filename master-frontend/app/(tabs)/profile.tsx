import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import * as SecureStore from "expo-secure-store";

import { useThemeColors } from "../../hooks/use-theme-colors";

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();

  const [userName, setUserName] = useState("");
  const [income, setIncome] = useState("0,00");
  const [incomeType, setIncomeType] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  // Recarrega os dados sempre que o utilizador volta a este ecrã
  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [])
  );

  const loadProfile = async () => {
    try {
      setIsLoading(true);
      const name = await SecureStore.getItemAsync("master_user_name");
      const storedIncome = await SecureStore.getItemAsync("master_user_income");
      const storedType = await SecureStore.getItemAsync("master_income_type");

      if (name) setUserName(name);
      if (storedIncome) {
        setIncome(
          parseFloat(storedIncome).toLocaleString("pt-BR", {
            minimumFractionDigits: 2,
          })
        );
      }
      setIncomeType(storedType === "AUTO" ? "Automática" : "Manual");
    } catch (error) {
      console.error("Erro ao carregar perfil:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    // Limpeza de todos os dados locais por segurança
    await SecureStore.deleteItemAsync("master_jwt_token");
    await SecureStore.deleteItemAsync("master_user_name");
    await SecureStore.deleteItemAsync("master_user_income");
    await SecureStore.deleteItemAsync("master_income_type");
    await SecureStore.deleteItemAsync("master_income_day");
    router.replace("/login");
  };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView
        contentContainerClassName="px-6 pb-20"
        showsVerticalScrollIndicator={false}
      >
        <View className="py-8">
          <Text className="text-[32px] font-bold tracking-tight text-text-main">
            Perfil
          </Text>
        </View>

        {/* HEADER DO USUÁRIO */}
        <View className="mb-10 flex-row items-center">
          <View className="h-16 w-16 items-center justify-center rounded-full border border-border bg-surface shadow-sm">
            <Feather name="user" size={26} color={colors.primary} />
          </View>
          <View className="ml-4">
            <Text className="text-[13px] font-medium text-text-muted">
              Conta MASTER
            </Text>
            <Text className="text-[22px] font-bold text-text-main">
              {userName || "Usuário"}
            </Text>
          </View>
        </View>

        {/* MENU DE OPÇÕES (ESTILO LISTA LIMPA) */}
        <View className="bg-surface border border-border rounded-[28px] overflow-hidden shadow-sm mb-8">
          
          {/* Opção: Renda e Injeção (O antigo card interativo agora é este botão) */}
          <TouchableOpacity
            onPress={() => router.push("/income-settings")}
            activeOpacity={0.7}
            className="flex-row items-center justify-between p-5 border-b border-border"
          >
            <View className="flex-row items-center flex-1">
              <View className="w-10 h-10 bg-primary/10 rounded-full items-center justify-center mr-4">
                <Feather name="dollar-sign" size={20} color={colors.primary} />
              </View>
              <View className="flex-1">
                <Text className="text-text-main font-bold text-[16px]">
                  Renda e Injeção
                </Text>
                {isLoading ? (
                  <ActivityIndicator size="small" color={colors.textMuted} className="self-start mt-1" />
                ) : (
                  <Text className="text-text-muted text-[12px]">
                    R$ {income} • {incomeType}
                  </Text>
                )}
              </View>
            </View>
            <Feather name="chevron-right" size={20} color={colors.textMuted} />
          </TouchableOpacity>

          {/* Opção: Segurança */}
          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: "/setup-pattern",
                params: { update: "true" },
              })
            }
            activeOpacity={0.7}
            className="flex-row items-center justify-between p-5 border-b border-border"
          >
            <View className="flex-row items-center">
              <View className="w-10 h-10 bg-surface border border-border rounded-full items-center justify-center mr-4">
                <Feather name="lock" size={18} color={colors.textMain} />
              </View>
              <View>
                <Text className="text-text-main font-bold text-[16px]">
                  Segurança
                </Text>
                <Text className="text-text-muted text-[12px]">
                  Alterar padrão de acesso
                </Text>
              </View>
            </View>
            <Feather name="chevron-right" size={20} color={colors.textMuted} />
          </TouchableOpacity>

          {/* Opção: Notificações (Placeholder para futuras features) */}
          <TouchableOpacity
            activeOpacity={0.7}
            className="flex-row items-center justify-between p-5 opacity-50"
          >
            <View className="flex-row items-center">
              <View className="w-10 h-10 bg-surface border border-border rounded-full items-center justify-center mr-4">
                <Feather name="bell" size={18} color={colors.textMain} />
              </View>
              <Text className="text-text-main font-bold text-[16px]">
                Notificações
              </Text>
            </View>
            <Text className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">BREVE</Text>
          </TouchableOpacity>

        </View>

        {/* ÁREA DE PERIGO: LOGOUT */}
        <TouchableOpacity
          onPress={handleLogout}
          activeOpacity={0.8}
          className="flex-row items-center justify-center rounded-2xl bg-danger p-4 shadow-sm"
        >
          <Feather name="log-out" size={18} color="#FFFFFF" />
          <Text className="ml-2 font-bold tracking-wide text-white">
            Sair da Conta
          </Text>
        </TouchableOpacity>

        <Text className="text-center text-text-muted text-[11px] mt-8">
          MASTER App • Versão 1.0.0
        </Text>
      </ScrollView>
    </View>
  );
}