import React, { useEffect, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";

import { apiFetch } from "@/services/api";
import { useThemeColors } from "../hooks/use-theme-colors";
import { IncomeInjectionSelector } from "../components/ui/IncomeInjectionSelector";
import { CustomAlert } from "../components/ui/CustomAlert";

export default function IncomeSettingsScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();

  const [income, setIncome] = useState("");
  const [incomeType, setIncomeType] = useState<"AUTO" | "MANUAL">("MANUAL");
  const [incomeDay, setIncomeDay] = useState("5");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [alertConfig, setAlertConfig] = useState({ visible: false, title: "", message: "", type: "success" as any });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    const storedIncome = await SecureStore.getItemAsync("master_user_income");
    const storedType = await SecureStore.getItemAsync("master_income_type") as "AUTO" | "MANUAL";
    const storedDay = await SecureStore.getItemAsync("master_income_day");

    if (storedIncome) setIncome(storedIncome);
    if (storedType) setIncomeType(storedType);
    
    // Se ele já tinha um dia guardado, usa-o. Se não (ou se era MANUAL), assume "5" por defeito.
    if (storedDay) {
      setIncomeDay(storedDay);
    } else {
      setIncomeDay("5");
    }
    
    setIsLoading(false);
  };

  const handleSave = async () => {
    // Tratamento robusto para valores como "3.000,00"
    const rawIncome = income.replace(/\./g, "").replace(",", ".");
    const incomeValue = parseFloat(rawIncome);

    if (!income.trim() || isNaN(incomeValue) || incomeValue <= 0) {
      return setAlertConfig({ visible: true, title: "Aviso", message: "Insira um valor de renda válido.", type: "warning" });
    }

    const dayNum = parseInt(incomeDay);
    if (incomeType === "AUTO" && (isNaN(dayNum) || dayNum < 1 || dayNum > 31)) {
      return setAlertConfig({ visible: true, title: "Aviso", message: "Dia de recebimento inválido.", type: "warning" });
    }

    setIsSaving(true);
    try {
      const payload = { 
        monthlyIncome: incomeValue, 
        incomeType: incomeType, 
        incomeDay: incomeType === "AUTO" ? dayNum : null 
      };

      // CORREÇÃO CRÍTICA: Os headers "Content-Type" são obrigatórios para o Spring Boot aceitar o JSON
      const response = await apiFetch("/users/onboarding", { 
        method: "PUT", 
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload) 
      });
      
      if (!response.ok) throw new Error("Erro no backend: " + response.status);

      // Guardar localmente
      await SecureStore.setItemAsync("master_user_income", incomeValue.toString());
      await SecureStore.setItemAsync("master_income_type", incomeType);
      
      if (incomeType === "AUTO") {
        await SecureStore.setItemAsync("master_income_day", incomeDay);
      } else {
        // Se mudou para MANUAL, limpamos o dia antigo da memória
        await SecureStore.deleteItemAsync("master_income_day");
      }

      router.back();
    } catch (error) {
      console.log("Falha ao salvar configurações:", error);
      setAlertConfig({ visible: true, title: "Erro", message: "Não foi possível salvar as configurações.", type: "error" });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <View className="flex-1 bg-background items-center justify-center"><ActivityIndicator color={colors.primary} /></View>;

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center justify-between px-6 py-4">
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 bg-surface border border-border rounded-full items-center justify-center">
          <Feather name="chevron-left" size={24} color={colors.textMain} />
        </TouchableOpacity>
        <Text className="text-text-main text-[18px] font-bold">Configurações de Renda</Text>
        <View className="w-10" />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1">
        <ScrollView contentContainerClassName="px-6 pt-4 pb-10" keyboardShouldPersistTaps="handled">
          
          <View className="mb-8">
            <Text className="text-text-muted text-[12px] font-bold uppercase tracking-wider mb-3 ml-1">Quanto recebe mensalmente?</Text>
            <View className="flex-row items-center bg-surface border border-border rounded-[24px] px-6 py-5 shadow-sm">
              <Text className="text-primary text-[24px] font-bold mr-2">R$</Text>
              <TextInput
                className="flex-1 text-text-main text-[28px] font-bold"
                keyboardType="numeric"
                value={income}
                onChangeText={setIncome}
                placeholder="0,00"
                autoFocus
              />
            </View>
          </View>

          <View className="bg-surface border border-border rounded-[28px] p-6 shadow-sm mb-8">
            <IncomeInjectionSelector 
              incomeType={incomeType}
              onIncomeTypeChange={setIncomeType}
              incomeDay={incomeDay}
              onIncomeDayChange={setIncomeDay}
              isEditable={true}
            />
          </View>

          <Text className="text-text-muted text-[13px] text-center px-4 leading-5">
            Ao alterar a sua renda, o MASTER atualizará automaticamente os seus limites de gastos baseados na regra 50/30/20.
          </Text>

          <TouchableOpacity 
            onPress={handleSave}
            disabled={isSaving}
            className={`h-14 rounded-2xl items-center justify-center mt-10 shadow-lg ${isSaving ? 'bg-primary/50' : 'bg-primary'}`}
          >
            {isSaving ? <ActivityIndicator color="#FFF" /> : <Text className="text-white font-bold text-[16px]">Salvar Alterações</Text>}
          </TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>

      <CustomAlert 
        visible={alertConfig.visible} 
        title={alertConfig.title} 
        message={alertConfig.message} 
        type={alertConfig.type} 
        onClose={() => setAlertConfig({...alertConfig, visible: false})} 
      />
    </View>
  );
}