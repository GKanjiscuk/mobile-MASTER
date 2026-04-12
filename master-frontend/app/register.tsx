import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CustomAlert } from "../components/ui/CustomAlert";
import { Input } from "../components/ui/Input";

export default function RegisterScreen() {
  const insets = useSafeAreaInsets();

  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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

  const handleNextStep = () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      showAlert("Aviso", "Preencha todos os campos para continuar.", "warning");
      return;
    }

    const emailRegex = /\S+@\S+\.\S+/;
    if (!emailRegex.test(email)) {
      showAlert(
        "E-mail Inválido",
        "Por favor, digite um formato de e-mail válido.",
        "error",
      );
      return;
    }

    if (password.length < 6) {
      showAlert(
        "Senha Curta",
        "A senha precisa ter pelo menos 6 caracteres.",
        "error",
      );
      return;
    }

    setStep(2);
  };

  const handleRegister = async () => {
    if (!goal) {
      showAlert("Aviso", "Selecione um objetivo para finalizar.", "warning");
      return;
    }

    setIsLoading(true);

    try {
      const API_URL = process.env.EXPO_PUBLIC_API_URL;

      const response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          primaryGoal: goal,
        }),
      });

      if (!response.ok) {
        throw new Error("Erro ao cadastrar");
      }

      showAlert(
        "Sucesso!",
        "Sua conta foi criada. Faça o login para entrar.",
        "success",
        () => {
          setAlertConfig((prev) => ({ ...prev, visible: false }));
          router.replace("/login");
        },
      );
    } catch (error) {
      console.error(error);

      showAlert(
        "Erro",
        "Não foi possível criar a conta. Tente novamente ou verifique se o e-mail já existe.",
        "error",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View
      style={{ flex: 1, backgroundColor: "#0D0D0D", paddingTop: insets.top }}
    >
      <View className="flex-row items-center px-6 py-4">
        <TouchableOpacity
          onPress={() => (step === 2 ? setStep(1) : router.back())}
          className="h-10 w-10 items-center justify-center rounded-full border border-[#2C2C2E] bg-[#1C1C1E]"
        >
          <Feather name="arrow-left" size={20} color="#E5E5EA" />
        </TouchableOpacity>

        <View className="ml-6 flex-1 flex-row gap-2">
          <View className="h-2 flex-1 rounded-full bg-[#00D6BA]" />
          <View
            className={`h-2 flex-1 rounded-full ${step === 2 ? "bg-[#00D6BA]" : "bg-[#2C2C2E]"}`}
          />
        </View>
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerClassName="flex-grow px-6 justify-between pb-8"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {step === 1 && (
            <View className="mt-2 flex-1 justify-center">
              <Text className="mb-2 text-[28px] font-bold tracking-tight text-[#E5E5EA]">
                Crie sua conta
              </Text>
              <Text className="mb-8 text-[14px] text-[#636366]">
                Comece sua jornada financeira com o MASTER.
              </Text>

              <View>
                <Input
                  label="Nome"
                  iconName="user"
                  placeholder="Como quer ser chamado?"
                  value={name}
                  onChangeText={setName}
                  editable={!isLoading}
                />

                <Input
                  label="E-mail"
                  iconName="mail"
                  placeholder="seu@email.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                  editable={!isLoading}
                />

                <Input
                  label="Senha"
                  iconName="lock"
                  placeholder="Crie uma senha forte (mín. 6 caracteres)"
                  isPassword={true}
                  value={password}
                  onChangeText={setPassword}
                  editable={!isLoading}
                />
              </View>

              <TouchableOpacity
                onPress={handleNextStep}
                activeOpacity={0.85}
                disabled={isLoading}
                className="mt-8 h-14 items-center justify-center rounded-2xl bg-[#00D6BA] shadow-lg"
              >
                <Text className="text-[16px] font-bold tracking-[0.5px] text-[#0D0D0D]">
                  Continuar
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {step === 2 && (
            <View className="mt-4 flex-1">
              <Text className="mb-2 text-center text-[24px] font-bold tracking-tight text-[#E5E5EA]">
                Qual o seu principal objetivo?
              </Text>
              <Text className="mb-6 text-center text-[14px] text-[#636366]">
                Vamos personalizar sua experiência.
              </Text>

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

              <View className="mt-8">
                <TouchableOpacity
                  onPress={handleRegister}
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
                      Finalizar Cadastro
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