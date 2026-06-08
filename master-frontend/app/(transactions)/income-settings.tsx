import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { apiFetch } from "@/services/api";
import { CustomAlert } from "../../components/ui/CustomAlert";
import { IncomeInjectionSelector } from "../../components/ui/IncomeInjectionSelector";
import { useThemeColors } from "../../hooks/use-theme-colors";
import { getStyles } from "../../styles/income-settings.styles"; // ✅ IMPORTAÇÃO DO CSS EXTERNO

export default function IncomeSettingsScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const styles = useMemo(() => getStyles(colors), [colors]); // ✅ INJEÇÃO DINÂMICA DE ESTILOS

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

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Feather name="chevron-left" size={24} color={colors.textMain} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Configurações de Renda</Text>
        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.keyboardAvoiding}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          
          <View style={styles.inputSection}>
            <Text style={styles.inputLabel}>Quanto recebe mensalmente?</Text>
            <View style={styles.inputContainer}>
              <Text style={styles.currencySymbol}>R$</Text>
              <TextInput
                style={styles.textInput}
                keyboardType="numeric"
                value={income}
                onChangeText={setIncome}
                placeholder="0,00"
                placeholderTextColor={colors.textMuted}
                autoFocus
              />
            </View>
          </View>

          <View style={styles.selectorContainer}>
            <IncomeInjectionSelector 
              incomeType={incomeType}
              onIncomeTypeChange={setIncomeType}
              incomeDay={incomeDay}
              onIncomeDayChange={setIncomeDay}
              isEditable={true}
            />
          </View>

          <Text style={styles.helperText}>
            Ao alterar a sua renda, o MASTER atualizará automaticamente os seus limites de gastos baseados na regra 50/30/20.
          </Text>

          <TouchableOpacity 
            onPress={handleSave}
            disabled={isSaving}
            style={[styles.saveButton, isSaving ? styles.saveButtonDisabled : styles.saveButtonActive]}
          >
            {isSaving ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.saveButtonText}>Salvar Alterações</Text>
            )}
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