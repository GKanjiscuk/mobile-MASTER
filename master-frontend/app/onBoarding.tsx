import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as SecureStore from "expo-secure-store";

import { CustomAlert } from "../components/ui/CustomAlert";
import { apiFetch } from "@/services/api";

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  const [income, setIncome] = useState("");
  const [goal, setGoal] = useState<string | null>(null);

  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: "",
    message: "",
    type: "error" as "success" | "error" | "warning",
    onClose: () => {},
  });

  const showAlert = (
    title: string,
    message: string,
    type: "success" | "error" | "warning",
    onClose: () => void = () =>
      setAlertConfig((prev) => ({ ...prev, visible: false })),
  ) => {
    setAlertConfig({ visible: true, title, message, type, onClose });
  };

  const goals = [
    {
      id: "PAY_DEBTS",
      title: "Sair das dívidas",
      desc: "Quitar pendências e limpar o nome",
      icon: "shield",
    },
    {
      id: "CONTROL_SPEND",
      title: "Controlar gastos",
      desc: "Saber exatamente para onde vai o dinheiro",
      icon: "pie-chart",
    },
    {
      id: "SAVE_FOR_SOMETHING",
      title: "Guardar dinheiro",
      desc: "Criar uma reserva ou comprar algo",
      icon: "target",
    },
    {
      id: "INVESTMENT",
      title: "Investimentos",
      desc: "Fazer o dinheiro render mais",
      icon: "trending-up",
    },
    {
      id: "OTHER",
      title: "Ainda não sei",
      desc: "Quero apenas me organizar melhor",
      icon: "compass",
    },
  ];

  const handleFinish = async () => {
    if (!goal) {
      showAlert("Aviso", "Selecione um objetivo para finalizar.", "warning");
      return;
    }

    setIsLoading(true);

    try {
      const incomeValue = parseFloat(income.replace(",", "."));

      const response = await apiFetch("/users/onboarding", {
        method: "PUT",
        body: JSON.stringify({
          monthlyIncome: incomeValue,
          primaryGoal: goal,
        }),
      });

      if (!response.ok) {
        throw new Error("Erro ao salvar perfil");
      }

      await SecureStore.setItemAsync("master_user_income", incomeValue.toString());
      router.replace("/(tabs)");
    } catch (error) {
      console.error(error);
      showAlert("Erro", "Não foi possível salvar os seus dados.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#0D0D0D",
        paddingTop: Math.max(insets.top, 40), 
      }}
    >
      
      <View className="flex-row gap-2 pt-3 px-6 pb-2">
        <View className="h-1.5 flex-1 rounded-full bg-[#00D6BA]" />
        <View
          className={`h-1.5 flex-1 rounded-full ${step === 2 ? "bg-[#00D6BA]" : "bg-[#2C2C2E]"}`}
        />
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerClassName="flex-grow px-6"
          
          contentContainerStyle={{ paddingBottom: Math.max(insets.bottom + 20, 48) }}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {step === 1 && (
            <View className="flex-1 pt-8 gap-4">
              <View className="mb-10">
                <Text className="mb-2 text-[28px] font-bold tracking-tight text-[#E5E5EA]">
                  Qual a sua renda mensal?
                </Text>
                <Text className="text-[14px] text-[#636366]">
                  Utilizamos este valor para calcular automaticamente as sugestões de orçamento.
                </Text>
              </View>

              <View className="flex-row items-center bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl px-6 py-5">
                <Text className="text-[#636366] text-[20px] font-bold mr-2">R$</Text>
                <TextInput
                  className="flex-1 text-[#E5E5EA] text-[24px] font-bold"
                  placeholder="0,00"
                  placeholderTextColor="#3A3A3C"
                  keyboardType="numeric"
                  value={income}
                  onChangeText={setIncome}
                  autoFocus
                />
              </View>

              <TouchableOpacity
                onPress={() => setStep(2)}
                activeOpacity={0.85}
                disabled={!income}
                className={`mt-8 h-14 items-center justify-center rounded-2xl shadow-lg ${
                  income ? "bg-[#00D6BA]" : "bg-[#00D6BA]/50"
                }`}
              >
                <Text className="text-[16px] font-bold tracking-[0.5px] text-[#0D0D0D]">
                  Continuar
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {step === 2 && (
            <View className="flex-1 justify-between pt-8">
              <View>
                
                
                <View className="mb-8 flex-row gap-2">
                  <TouchableOpacity
                    onPress={() => setStep(1)}
                    className="mb-4 h-10 w-10 items-center justify-center rounded-full border border-[#2C2C2E] bg-[#1C1C1E]"
                  >
                    <Feather name="arrow-left" size={20} color="#E5E5EA" />
                  </TouchableOpacity>

                  <View>
                      <Text className="mb-2 text-[20px] font-bold tracking-tight text-[#E5E5EA]">
                        Qual o seu principal objetivo?
                      </Text>
                  </View>
                </View>

                <View
                  className="gap-3"
                  style={{ opacity: isLoading ? 0.5 : 1 }}
                  pointerEvents={isLoading ? "none" : "auto"}
                >
                  {goals.map((item) => {
                    const isSelected = goal === item.id;
                    return (
                      <TouchableOpacity
                        key={item.id}
                        onPress={() => setGoal(item.id)}
                        activeOpacity={0.7}
                        className={`flex-row items-center rounded-2xl border-2 p-4 ${
                          isSelected
                            ? "border-[#00D6BA] bg-[#00D6BA]/10"
                            : "border-[#2C2C2E] bg-[#1C1C1E]"
                        }`}
                      >
                        <View
                          className={`h-12 w-12 items-center justify-center rounded-full border ${
                            isSelected
                              ? "border-[#00D6BA] bg-[#0D0D0D]"
                              : "border-[#2C2C2E] bg-[#0D0D0D]"
                          }`}
                        >
                          <Feather
                            name={item.icon as any}
                            size={20}
                            color={isSelected ? "#00D6BA" : "#E5E5EA"}
                          />
                        </View>

                        <View className="ml-4 flex-1">
                          <Text
                            className={`text-[16px] font-bold ${isSelected ? "text-[#00D6BA]" : "text-[#E5E5EA]"}`}
                          >
                            {item.title}
                          </Text>
                          <Text className="mt-0.5 text-[12px] text-[#636366]">
                            {item.desc}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              
              <View className="mt-8">
                <TouchableOpacity
                  onPress={handleFinish}
                  activeOpacity={0.85}
                  disabled={isLoading || !goal}
                  className={`h-14 items-center justify-center rounded-2xl shadow-lg ${
                    isLoading || !goal ? "bg-[#00D6BA]/50" : "bg-[#00D6BA]"
                  }`}
                >
                  {isLoading ? (
                    <ActivityIndicator color="#0D0D0D" />
                  ) : (
                    <Text className="text-[16px] font-bold tracking-[0.5px] text-[#0D0D0D]">
                      Finalizar Perfil
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <CustomAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={alertConfig.onClose}
      />
    </View>
  );
}