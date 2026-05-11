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

import { CustomAlert } from "../components/ui/CustomAlert";
import { Input } from "../components/ui/Input";
import { PatternUnlock } from "../components/ui/PatternUnlock";
import { useThemeColors } from "../hooks/use-theme-colors";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const [loginMode, setLoginMode] = useState<"PASSWORD" | "PATTERN">(
    "PASSWORD",
  );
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
    if (!email || !password)
      return showAlert(
        "Aviso",
        "Por favor, preencha o e-mail e a palavra-passe.",
        "warning",
      );
    setIsLoading(true);
    try {
      const response = await fetch(
        `${process.env.EXPO_PUBLIC_API_URL}/auth/login`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        },
      );
      if (!response.ok) throw new Error("Credenciais inválidas");
      const data = await response.json();

      await SecureStore.setItemAsync("master_jwt_token", data.token);
      await SecureStore.setItemAsync("master_user_name", data.name);
      await SecureStore.setItemAsync("master_user_email", email);
      await SecureStore.setItemAsync("master_user_password", password);

      const savedPattern = await SecureStore.getItemAsync(
        "master_user_pattern",
      );
      if (!data.monthlyIncome || data.monthlyIncome === 0)
        router.replace("/onBoarding");
      else if (!savedPattern) {
        await SecureStore.setItemAsync(
          "master_user_income",
          data.monthlyIncome.toString(),
        );
        router.replace("/setup-pattern");
      } else {
        await SecureStore.setItemAsync(
          "master_user_income",
          data.monthlyIncome.toString(),
        );
        router.replace("/(tabs)");
      }
    } catch (error) {
      showAlert(
        "Erro de Autenticação",
        "E-mail ou palavra-passe incorretos. Tente novamente.",
        "error",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handlePatternComplete = async (pattern: number[]) => {
    setIsLoading(true);
    try {
      const savedPatternStr = await SecureStore.getItemAsync(
        "master_user_pattern",
      );
      if (!savedPatternStr) {
        showAlert(
          "Aviso",
          "Nenhum padrão configurado. Inicie sessão com palavra-passe primeiro.",
          "warning",
        );
        setLoginMode("PASSWORD");
        setIsLoading(false);
        return;
      }

      const savedPattern: number[] = JSON.parse(savedPatternStr);
      if (
        pattern.length !== savedPattern.length ||
        !pattern.every((val, index) => val === savedPattern[index])
      ) {
        showAlert("Erro", "Padrão incorreto.", "error");
        setIsLoading(false);
        return;
      }

      const savedEmail = await SecureStore.getItemAsync("master_user_email");
      const savedPassword = await SecureStore.getItemAsync(
        "master_user_password",
      );
      if (!savedEmail || !savedPassword) {
        showAlert(
          "Sessão Expirada",
          "Dados de login não encontrados.",
          "warning",
        );
        setLoginMode("PASSWORD");
        setIsLoading(false);
        return;
      }

      const response = await fetch(
        `${process.env.EXPO_PUBLIC_API_URL}/auth/login`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: savedEmail, password: savedPassword }),
        },
      );
      if (!response.ok) throw new Error("Não foi possível reautenticar");
      const data = await response.json();
      await SecureStore.setItemAsync("master_jwt_token", data.token);
      router.replace("/(tabs)");
    } catch (error) {
      showAlert(
        "Erro de Conexão",
        "Não foi possível validar o acesso.",
        "error",
      );
      setLoginMode("PASSWORD");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerClassName="flex-grow px-6 justify-evenly pb-8"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View className="items-center justify-center">
            <Text className="text-[38px] font-extrabold tracking-[6px] text-primary">
              MASTER
            </Text>
            <Text className="text-[12px] tracking-[0.5px] text-text-muted">
              Gestão financeira inteligente
            </Text>
          </View>

          {loginMode === "PASSWORD" ? (
            <View>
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
                  label="Palavra-passe"
                  iconName="lock"
                  placeholder="A sua palavra-passe de acesso"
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
                className={`mt-8 h-14 items-center justify-center rounded-2xl shadow-lg ${isLoading ? "bg-primary/50" : "bg-primary"}`}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text className="text-[16px] font-bold tracking-[0.5px] text-white">
                    Entrar
                  </Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setLoginMode("PATTERN")}
                className="mt-10 flex-row items-center justify-center"
              >
                {/* CORRIGIDO */}
                <Feather name="grid" size={16} color={colors.primary} />
                <Text className="ml-2 font-bold text-primary">
                  Usar Padrão de Desenho
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View className="items-center">
              <Text className="mb-2 text-[24px] font-bold tracking-tight text-text-main">
                Desbloquear
              </Text>
              <Text className="mb-10 text-[14px] text-text-muted">
                Desenhe o seu padrão de segurança
              </Text>

              <View
                style={{ opacity: isLoading ? 0.5 : 1 }}
                pointerEvents={isLoading ? "none" : "auto"}
              >
                <PatternUnlock
                  onComplete={handlePatternComplete}
                  containerSize={320}
                />
              </View>

              {/* CORRIGIDO */}
              {isLoading && (
                <ActivityIndicator
                  color={colors.primary}
                  style={{ marginTop: 20, position: "absolute", bottom: 100 }}
                  size="large"
                />
              )}

              <TouchableOpacity
                onPress={() => setLoginMode("PASSWORD")}
                className="mt-12 h-14 w-full items-center justify-center rounded-2xl border border-border bg-surface shadow-sm"
                disabled={isLoading}
              >
                <Text className="font-bold text-text-main">
                  Usar Palavra-passe
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity
            onPress={() => router.push("/register")}
            className="mt-10 items-center"
          >
            <Text className="text-text-muted">
              Não tem conta?{" "}
              <Text className="font-bold text-primary"> Cadastre-se</Text>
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
