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
import * as SecureStore from "expo-secure-store";

import { CustomAlert } from "../components/ui/CustomAlert";
import { Input } from "../components/ui/Input";
import { PatternUnlock } from "../components/ui/PatternUnlock";
import { apiFetch } from "@/services/api";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const [loginMode, setLoginMode] = useState<"PASSWORD" | "PATTERN">("PASSWORD");
  const [isLoading, setIsLoading] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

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

  const handleLogin = async () => {
    if (!email || !password) {
      showAlert("Aviso", "Por favor, preencha o e-mail e a senha.", "warning");
      return;
    }

    setIsLoading(true);

    try {
      const API_URL = process.env.EXPO_PUBLIC_API_URL;

      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        throw new Error("Credenciais inválidas");
      }

      const data = await response.json();
      
      
      await SecureStore.setItemAsync("master_jwt_token", data.token);
      await SecureStore.setItemAsync("master_user_name", data.name);

      if (!data.monthlyIncome || data.monthlyIncome === 0) {
        router.replace("/onBoarding");
      } else {
        await SecureStore.setItemAsync("master_user_income", data.monthlyIncome.toString());
        router.replace("/(tabs)");
      }
      
    } catch (error) {
      console.error("Erro no login:", error);

      showAlert(
        "Erro de Autenticação",
        "E-mail ou senha incorretos. Tente novamente.",
        "error",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handlePatternComplete = (pattern: number[]) => {
    
    const CORRECT_PATTERN = [0, 3, 6, 7, 8];
    const isCorrect = 
      pattern.length === CORRECT_PATTERN.length && 
      pattern.every((val, index) => val === CORRECT_PATTERN[index]);

    if (isCorrect) {
      router.replace("/(tabs)");
    } else {
      showAlert("Erro", "Padrão de desbloqueio incorreto.", "error");
    }
  };

  return (
    <View
      style={{ flex: 1, backgroundColor: "#0D0D0D", paddingTop: insets.top }}
    >
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerClassName="flex-grow px-6 justify-evenly pb-8"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >

            <View className="justify-center items-center">
              <Text className="text-[38px] font-extrabold tracking-[6px] text-[#00D6BA]">
                    MASTER
                  </Text>
                  <Text className="text-[12px] tracking-[0.5px] text-[#636366]">
                    Gestão financeira inteligente
                  </Text>
            </View>

          {loginMode === "PASSWORD" ? (
            <View className="">

              <View>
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
                  placeholder="Sua senha de acesso"
                  isPassword={true}
                  value={password}
                  onChangeText={setPassword}
                  editable={!isLoading}
                />
              </View>

              <TouchableOpacity
                onPress={handleLogin}
                activeOpacity={0.85}
                disabled={isLoading}
                className={`mt-8 h-14 items-center justify-center rounded-2xl shadow-lg ${
                  isLoading ? "bg-[#00D6BA]/50" : "bg-[#00D6BA]"
                }`}
              >
                {isLoading ? (
                  <ActivityIndicator color="#0D0D0D" />
                ) : (
                  <Text className="text-[16px] font-bold tracking-[0.5px] text-[#0D0D0D]">
                    Entrar
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity 
                onPress={() => setLoginMode("PATTERN")} 
                className="mt-10 flex-row items-center justify-center"
              >
                <Feather name="grid" size={16} color="#00D6BA" />
                <Text className="ml-2 font-bold text-[#00D6BA]">
                  Usar Padrão de Desenho
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View className="items-center">
              <Text className="mb-2 text-[24px] font-bold tracking-tight text-[#E5E5EA]">
                Desbloquear
              </Text>
              <Text className="mb-10 text-[14px] text-[#636366]">
                Desenhe seu padrão de segurança
              </Text>
              
              <PatternUnlock onComplete={handlePatternComplete} containerSize={320} />

              <TouchableOpacity 
                onPress={() => setLoginMode("PASSWORD")} 
                className="mt-12 h-14 w-full items-center justify-center rounded-2xl border border-[#2C2C2E] bg-[#1C1C1E]"
              >
                <Text className="font-bold text-[#E5E5EA]">Usar Senha</Text>
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity 
            onPress={() => router.push("/register")} 
            className="mt-10 items-center"
          >
            <Text className="text-[#636366]">
              Não tem conta? <Text className="font-bold text-[#00D6BA]"> Cadastre-se</Text>
            </Text>
          </TouchableOpacity>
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