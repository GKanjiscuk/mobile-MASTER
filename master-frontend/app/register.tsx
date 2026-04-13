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
  const [isLoading, setIsLoading] = useState(false);

  const [name, setName] = useState("");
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

  const handleRegister = async () => {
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
    <View style={{ flex: 1, backgroundColor: "#0D0D0D", paddingTop: insets.top }}>
      <View className="flex-row items-center px-6 py-4">
        <TouchableOpacity
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-full border border-[#2C2C2E] bg-[#1C1C1E]"
        >
          <Feather name="arrow-left" size={20} color="#E5E5EA" />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerClassName="flex-grow px-6"
          contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 24) }}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          
          <View className="flex-1 py-4">
            
            
            <View className="flex-1 gap-5">
              <View className="mb-10">
                <Text className="mb-2 text-[28px] font-bold tracking-tight text-[#E5E5EA]">
                  Crie sua conta
                </Text>
                <Text className="text-[14px] text-[#636366]">
                  Comece sua jornada financeira com o MASTER.
                </Text>
              </View>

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
                  placeholder="Crie uma senha (mín. 6 caracteres)"
                  isPassword={true}
                  value={password}
                  onChangeText={setPassword}
                  editable={!isLoading}
                />
              </View>
            </View>

            
            <TouchableOpacity
              onPress={handleRegister}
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
                  Cadastrar
                </Text>
              )}
            </TouchableOpacity>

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