import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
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

import { CustomAlert } from "../../components/ui/CustomAlert";
import { Input } from "../../components/ui/Input";
import { useThemeColors } from "../../hooks/use-theme-colors";
import { getStyles } from "../../styles/register.styles";

export default function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const styles = useMemo(() => getStyles(colors), [colors]); 

  const [isLoading, setIsLoading] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phoneNumber, setPhoneNumber] = useState(""); // ✅ NOVO ESTADO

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
    if (!name.trim() || !email.trim() || !password.trim() || !phoneNumber.trim()) {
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
          phoneNumber, // ✅ ENVIADO PARA O JAVA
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
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Feather name="arrow-left" size={20} color={colors.textMain} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardAvoiding}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom, 24) }]}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          
          <View style={styles.mainContent}>
            
            <View style={styles.formSection}>
              <View style={styles.titleContainer}>
                <Text style={styles.title}>
                  Crie sua conta
                </Text>
                <Text style={styles.subtitle}>
                  Comece sua jornada financeira com o MASTER.
                </Text>
              </View>

              <View style={styles.inputsContainer}>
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

                {/* ✅ NOVO INPUT PARA TELEFONE */}
                <Input
                  label="Telefone (SMS)"
                  iconName="smartphone"
                  placeholder="(11) 99999-9999"
                  keyboardType="phone-pad"
                  value={phoneNumber}
                  onChangeText={setPhoneNumber}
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
              style={[styles.registerButton, isLoading ? styles.registerButtonDisabled : styles.registerButtonActive]}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.registerButtonText}>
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