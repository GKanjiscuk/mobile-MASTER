import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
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
import { PatternUnlock } from "../components/ui/PatternUnlock";
import { Input } from "../components/ui/Input";
import { CustomAlert } from "../components/ui/CustomAlert";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();

  
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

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
      router.replace("/(tabs)");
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
    if (pattern.length >= 4) {
      showAlert(
        "Padrão Correto",
        "Desbloqueando com o padrão...",
        "success",
        () => {
          setAlertConfig((prev) => ({ ...prev, visible: false }));
          router.replace("/(tabs)");
        },
      );
    }
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#0D0D0D",
        paddingTop: insets.top,
      }}
    >
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerClassName="flex-grow px-7 justify-center" 
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View className="mb-8">
            <View className="mb-5 mt-2 items-center">
              
              <Text className="text-[38px] font-extrabold tracking-[6px] text-[#00D6BA]">
                MASTER
              </Text>
              <Text className="text-[12px] tracking-[0.5px] text-[#636366]">
                Gestão financeira inteligente
              </Text>
            </View>

            
            <View className="">
              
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
                placeholder="••••••••"
                isPassword={true}
                value={password}
                onChangeText={setPassword}
                editable={!isLoading}
              />

              <TouchableOpacity className="self-end" disabled={isLoading}>
                <Text className="text-[12px] font-medium text-[#00D6BA]">
                  Esqueceu a senha?
                </Text>
              </TouchableOpacity>
            </View>

            
            <View className="mt-5 gap-5">
              <TouchableOpacity
                onPress={handleLogin}
                activeOpacity={0.85}
                disabled={isLoading}
                className={`h-12 items-center justify-center rounded-2xl shadow-lg ${
                  isLoading ? "bg-[#00D6BA]/60" : "bg-[#00D6BA]"
                }`}
              >
                {isLoading ? (
                  <ActivityIndicator color="#0D0D0D" />
                ) : (
                  <Text className="text-[15px] font-bold tracking-[0.5px] text-[#0D0D0D]">
                    Entrar
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => router.push("/register")}
                activeOpacity={0.75}
                disabled={isLoading}
                className="h-12 items-center justify-center rounded-2xl border border-[#2C2C2E] bg-[#1C1C1E]/50"
              >
                <Text className="text-[14px] font-semibold text-[#00D6BA]">
                  Criar nova conta
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View className="items-center">
            
            <View className="mb-4 w-full flex-row items-center">
              <View className="h-[1px] flex-1 bg-[#2C2C2E]" />
              <Text className="px-3 text-[10px] font-semibold uppercase tracking-[1px] text-[#48484A]">
                ou
              </Text>
              <View className="h-[1px] flex-1 bg-[#2C2C2E]" />
            </View>

            
            <Text className="mb-5 text-[10px] font-semibold tracking-[1.5px] text-[#636366]">
              DESBLOQUEIO RÁPIDO
            </Text>

            <View
              style={{ opacity: isLoading ? 0.5 : 1 }}
              pointerEvents={isLoading ? "none" : "auto"}
            >
              <PatternUnlock onComplete={handlePatternComplete} />
            </View>
          </View>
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