import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as SecureStore from "expo-secure-store";
import { CustomAlert } from "../components/ui/CustomAlert";
import { apiFetch } from "@/services/api";
import { useThemeColors } from "../hooks/use-theme-colors"; // <-- HOOK

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors(); // <-- INICIADO
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [income, setIncome] = useState("");
  const [goal, setGoal] = useState<string | null>(null);

  const [alertConfig, setAlertConfig] = useState({ visible: false, title: "", message: "", type: "error" as "success" | "error" | "warning", onClose: () => {} });

  const showAlert = (title: string, message: string, type: "success" | "error" | "warning", onClose: () => void = () => setAlertConfig((prev) => ({ ...prev, visible: false }))) => {
    setAlertConfig({ visible: true, title, message, type, onClose });
  };

  const goals = [
    { id: "PAY_DEBTS", title: "Sair das dívidas", desc: "Quitar pendências e limpar o nome", icon: "shield" },
    { id: "CONTROL_SPEND", title: "Controlar gastos", desc: "Saber exatamente para onde vai o dinheiro", icon: "pie-chart" },
    { id: "SAVE_FOR_SOMETHING", title: "Guardar dinheiro", desc: "Criar uma reserva ou comprar algo", icon: "target" },
    { id: "INVESTMENT", title: "Investimentos", desc: "Fazer o dinheiro render mais", icon: "trending-up" },
    { id: "OTHER", title: "Ainda não sei", desc: "Quero apenas me organizar melhor", icon: "compass" },
  ];

 const handleFinish = async () => {
    if (!goal) return showAlert("Aviso", "Selecione um objetivo para finalizar.", "warning");
    setIsLoading(true);
    try {
      const incomeValue = parseFloat(income.replace(",", "."));
      
      // 1. Salva o perfil e as metas
      const response = await apiFetch("/users/onboarding", { method: "PUT", body: JSON.stringify({ monthlyIncome: incomeValue, primaryGoal: goal }) });
      if (!response.ok) throw new Error("Erro ao salvar perfil");
      await SecureStore.setItemAsync("master_user_income", incomeValue.toString());

      // 2. MAGIA ACONTECE AQUI: Criação da transação inicial de Renda
      try {
        // Tenta encontrar a categoria de Renda primeiro
        const catRes = await apiFetch("/categories", { method: "GET" });
        let categoryId = null;
        if (catRes.ok) {
          const cats = await catRes.json();
          // Procura categorias que tenham a palavra renda ou salário
          const rendaCat = cats.find((c: any) => c.name.toLowerCase().includes("renda") || c.name.toLowerCase().includes("salário"));
          if (rendaCat) categoryId = rendaCat.id;
        }

        // Regista a transação de entrada
        await apiFetch("/transactions", {
          method: "POST",
          body: JSON.stringify({
            type: "INCOME",
            amount: incomeValue,
            description: "Saldo Inicial (Renda)",
            date: new Date().toISOString(),
            categoryId: categoryId,
            splitWithCount: 1
          })
        });
      } catch (e) {
        console.log("Falha silenciosa ao gerar transação inicial", e);
      }

      router.replace("/setup-pattern");
    } catch (error) { 
      showAlert("Erro", "Não foi possível salvar os seus dados.", "error"); 
    } finally { 
      setIsLoading(false); 
    }
  };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: Math.max(insets.top, 40) }}>
      <View className="flex-row gap-2 pt-3 px-6 pb-2">
        <View className="h-1.5 flex-1 rounded-full bg-primary" />
        <View className={`h-1.5 flex-1 rounded-full ${step === 2 ? "bg-primary" : "bg-border"}`} />
      </View>

      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerClassName="flex-grow px-6" contentContainerStyle={{ paddingBottom: Math.max(insets.bottom + 20, 48) }} showsVerticalScrollIndicator={false} bounces={false}>
          {step === 1 && (
            <View className="flex-1 pt-8 gap-4">
              <View className="mb-10">
                <Text className="mb-2 text-[28px] font-bold tracking-tight text-text-main">Qual a sua renda mensal?</Text>
                <Text className="text-[14px] text-text-muted">Utilizamos este valor para calcular automaticamente as sugestões de orçamento.</Text>
              </View>

              <View className="flex-row items-center bg-surface border border-border rounded-2xl px-6 py-5 shadow-sm">
                <Text className="text-text-muted text-[20px] font-bold mr-2">R$</Text>
                <TextInput className="flex-1 text-text-main text-[24px] font-bold" placeholder="0,00" placeholderTextColor="#8E8E93" keyboardType="numeric" value={income} onChangeText={setIncome} autoFocus />
              </View>

              <TouchableOpacity onPress={() => setStep(2)} activeOpacity={0.85} disabled={!income} className={`mt-8 h-14 items-center justify-center rounded-2xl shadow-lg ${income ? "bg-primary" : "bg-primary/50"}`}>
                <Text className="text-[16px] font-bold tracking-[0.5px] text-white">Continuar</Text>
              </TouchableOpacity>
            </View>
          )}

          {step === 2 && (
            <View className="flex-1 justify-between pt-8">
              <View>
                <View className="mb-8 flex-row gap-2">
                  <TouchableOpacity onPress={() => setStep(1)} className="mb-4 h-10 w-10 items-center justify-center rounded-full border border-border bg-surface shadow-sm">
                    {/* CORRIGIDO */}
                    <Feather name="arrow-left" size={20} color={colors.textMain} />
                  </TouchableOpacity>
                  <View><Text className="mb-2 text-[20px] font-bold tracking-tight text-text-main">Qual o seu principal objetivo?</Text></View>
                </View>

                <View className="gap-3" style={{ opacity: isLoading ? 0.5 : 1 }} pointerEvents={isLoading ? "none" : "auto"}>
                  {goals.map((item) => {
                    const isSelected = goal === item.id;
                    return (
                      <TouchableOpacity key={item.id} onPress={() => setGoal(item.id)} activeOpacity={0.7} className={`flex-row items-center rounded-2xl border-2 p-4 shadow-sm ${isSelected ? "border-primary bg-primary/10" : "border-border bg-surface"}`}>
                        <View className={`h-12 w-12 items-center justify-center rounded-full border ${isSelected ? "border-primary bg-background" : "border-border bg-background"}`}>
                          {/* CORRIGIDO */}
                          <Feather name={item.icon as any} size={20} color={isSelected ? colors.primary : colors.textMain} />
                        </View>
                        <View className="ml-4 flex-1">
                          <Text className={`text-[16px] font-bold ${isSelected ? "text-primary" : "text-text-main"}`}>{item.title}</Text>
                          <Text className="mt-0.5 text-[12px] text-text-muted">{item.desc}</Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View className="mt-8">
                <TouchableOpacity onPress={handleFinish} activeOpacity={0.85} disabled={isLoading || !goal} className={`h-14 items-center justify-center rounded-2xl shadow-lg ${isLoading || !goal ? "bg-primary/50" : "bg-primary"}`}>
                  {isLoading ? <ActivityIndicator color="#FFFFFF" /> : <Text className="text-[16px] font-bold tracking-[0.5px] text-white">Finalizar Perfil</Text>}
                </TouchableOpacity>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <CustomAlert visible={alertConfig.visible} title={alertConfig.title} message={alertConfig.message} type={alertConfig.type} onClose={alertConfig.onClose} />
    </View>
  );
}