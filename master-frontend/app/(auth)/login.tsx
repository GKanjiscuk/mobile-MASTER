import { Feather } from "@expo/vector-icons";
import * as LocalAuthentication from 'expo-local-authentication';
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, InteractionManager, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CustomAlert } from "../../components/ui/CustomAlert";
import { Input } from "../../components/ui/Input";
import { PatternUnlock } from "../../components/ui/PatternUnlock";
import { useThemeColors } from "../../hooks/use-theme-colors";
import { getStyles } from "../../styles/login.styles";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const isMounted = useRef(true);

  const [loginMode, setLoginMode] = useState<"PASSWORD" | "PATTERN">("PASSWORD");
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  
  const [isBiometricSupported, setIsBiometricSupported] = useState(false);

  const [alertConfig, setAlertConfig] = useState({ visible: false, title: "", message: "", type: "error" as "success" | "error" | "warning", onClose: () => {} });

  useEffect(() => {
    isMounted.current = true;
    checkBiometricSupport();
    return () => {
      isMounted.current = false;
    };
  }, []);

  const checkBiometricSupport = async () => {
    const compatible = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    if (compatible && enrolled) {
      setIsBiometricSupported(true);
    }
  };

  const showAlert = (title: string, message: string, type: "success" | "error" | "warning", onClose: () => void = () => { if (isMounted.current) setAlertConfig((prev) => ({ ...prev, visible: false })); }) => {
    if (isMounted.current) {
      setAlertConfig({ visible: true, title, message, type, onClose });
    }
  };

  const handleLogin = async () => {
    if (!email || !password) return showAlert("Aviso", "Por favor, preencha o e-mail e a palavra-passe.", "warning");
    
    setIsLoading(true);
    let success = false;
    let routeTo = "";

    try {
      const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/auth/login`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }),
      });
      if (!response.ok) throw new Error("Credenciais inválidas");
      const data = await response.json();

      await SecureStore.setItemAsync("master_jwt_token", data.token);
      await SecureStore.setItemAsync("master_user_name", data.name);
      await SecureStore.setItemAsync("master_user_email", email);
      await SecureStore.setItemAsync("master_user_password", password);

      if (data.phoneNumber) {
        await SecureStore.setItemAsync("master_user_phone", data.phoneNumber);
      }

      const savedPattern = await SecureStore.getItemAsync("master_user_pattern");
      await SecureStore.setItemAsync("master_user_income", (data.monthlyIncome || 0).toString());

      if (!data.monthlyIncome || data.monthlyIncome === 0) routeTo = "/onBoarding";
      else if (!savedPattern) routeTo = "/setup-pattern";
      else routeTo = "/(tabs)";

      success = true;
    } catch (error) {
      showAlert("Erro de Autenticação", "E-mail ou palavra-passe incorretos. Tente novamente.", "error");
      if (isMounted.current) setIsLoading(false);
    }

    if (success) {
      setTimeout(() => {
        InteractionManager.runAfterInteractions(() => {
          router.replace(routeTo as any);
        });
      }, 300);
    }
  };

  const handleBiometricAuth = async () => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Desbloqueie o acesso ao MASTER',
        fallbackLabel: 'Usar palavra-passe',
        cancelLabel: 'Cancelar',
        disableDeviceFallback: false,
      });

      if (result.success) {
        setIsLoading(true);
        const savedEmail = await SecureStore.getItemAsync("master_user_email");
        const savedPassword = await SecureStore.getItemAsync("master_user_password");

        if (!savedEmail || !savedPassword) {
          showAlert("Aviso", "Nenhum dado salvo. Faça login com senha na primeira vez.", "warning");
          if (isMounted.current) setIsLoading(false);
          return;
        }

        const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/auth/login`, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: savedEmail, password: savedPassword }),
        });
        
        if (!response.ok) throw new Error("Não foi possível reautenticar");
        const data = await response.json();
        
        await SecureStore.setItemAsync("master_jwt_token", data.token);

        if (data.phoneNumber) {
          await SecureStore.setItemAsync("master_user_phone", data.phoneNumber);
        }
        
        setTimeout(() => {
          InteractionManager.runAfterInteractions(() => {
            router.replace("/(tabs)");
          });
        }, 300);
      }
    } catch (error) {
      showAlert("Erro", "Falha ao validar a biometria.", "error");
      if (isMounted.current) setIsLoading(false);
    }
  };

  const handlePatternComplete = async (pattern: number[]) => {
    setIsLoading(true);
    let success = false;

    try {
      const savedPatternStr = await SecureStore.getItemAsync("master_user_pattern");
      if (!savedPatternStr) {
        showAlert("Aviso", "Nenhum padrão configurado. Inicie sessão com palavra-passe primeiro.", "warning");
        if (isMounted.current) {
          setLoginMode("PASSWORD");
          setIsLoading(false);
        }
        return;
      }
      const savedPattern: number[] = JSON.parse(savedPatternStr);
      if (pattern.length !== savedPattern.length || !pattern.every((val, index) => val === savedPattern[index])) {
        showAlert("Erro", "Padrão incorreto.", "error");
        if (isMounted.current) setIsLoading(false);
        return;
      }

      const savedEmail = await SecureStore.getItemAsync("master_user_email");
      const savedPassword = await SecureStore.getItemAsync("master_user_password");
      if (!savedEmail || !savedPassword) {
        showAlert("Sessão Expirada", "Dados de login não encontrados.", "warning");
        if (isMounted.current) {
          setLoginMode("PASSWORD");
          setIsLoading(false);
        }
        return;
      }

      const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/auth/login`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: savedEmail, password: savedPassword }),
      });
      
      if (!response.ok) throw new Error("Não foi possível reautenticar");
      const data = await response.json();
      await SecureStore.setItemAsync("master_jwt_token", data.token);

      if (data.phoneNumber) {
        await SecureStore.setItemAsync("master_user_phone", data.phoneNumber);
      }
      
      success = true;
    } catch (error) {
      showAlert("Erro de Conexão", "Não foi possível validar o acesso.", "error");
      if (isMounted.current) {
        setLoginMode("PASSWORD");
        setIsLoading(false);
      }
    } 

    if (success) {
      setTimeout(() => {
        InteractionManager.runAfterInteractions(() => {
          router.replace("/(tabs)");
        });
      }, 300);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} bounces={false}>
          
          <View style={styles.logoContainer}>
            <Text style={styles.logoText}>MASTER</Text>
            <Text style={styles.logoSubText}>Gestão financeira inteligente</Text>
          </View>

          {loginMode === "PASSWORD" ? (
            <View>
              <View>
                <Input label="E-mail" iconName="mail" placeholder="seu@email.com" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} editable={!isLoading} />
                <Input label="Palavra-passe" iconName="lock" placeholder="A sua palavra-passe de acesso" isPassword={true} value={password} onChangeText={setPassword} editable={!isLoading} />
              </View>
              
              <TouchableOpacity onPress={handleLogin} activeOpacity={0.85} disabled={isLoading} style={[styles.loginBtn, isLoading ? styles.loginBtnDisabled : styles.loginBtnActive]}>
                {isLoading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.loginBtnText}>Entrar</Text>}
              </TouchableOpacity>
              
              {/* ✅ MODO SENHA: Padrão e Biometria Alinhados */}
              <View style={styles.altLoginWrapper}>
                <TouchableOpacity onPress={() => { if (!isLoading) setLoginMode("PATTERN"); }} style={styles.altLoginBtn}>
                  <Feather name="grid" size={16} color={colors.primary} />
                  <Text style={styles.altLoginText}>Padrão</Text>
                </TouchableOpacity>

                {isBiometricSupported && (
                  <>
                    <View style={[styles.altLoginDivider, { backgroundColor: colors.border }]} />
                    <TouchableOpacity onPress={handleBiometricAuth} disabled={isLoading} style={styles.altLoginBtn}>
                      <Feather name="aperture" size={16} color={colors.primary} />
                      <Text style={styles.altLoginText}>Biometria</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </View>
          ) : (
            <View style={styles.unlockHeader}>
              <Text style={styles.unlockTitle}>Desbloquear</Text>
              <Text style={styles.unlockSub}>Desenhe o seu padrão de segurança</Text>

              <View>
                <PatternUnlock onComplete={handlePatternComplete} containerSize={320} />
                {isLoading && <View style={[StyleSheet.absoluteFill, { zIndex: 10, elevation: 10, backgroundColor: 'transparent' }]} />}
              </View>

              <ActivityIndicator animating={isLoading} color={colors.primary} style={{ marginTop: 20, position: "absolute", bottom: 100, opacity: isLoading ? 1 : 0 }} size="large" />

              {/* ✅ MODO PADRÃO: Palavra-passe e Biometria com a mesma estilização visual */}
              <View style={styles.altLoginWrapper}>
                <TouchableOpacity onPress={() => setLoginMode("PASSWORD")} disabled={isLoading} style={styles.altLoginBtn}>
                  <Feather name="lock" size={16} color={colors.primary} />
                  <Text style={styles.altLoginText}>Palavra-passe</Text>
                </TouchableOpacity>

                {isBiometricSupported && (
                  <>
                    <View style={[styles.altLoginDivider, { backgroundColor: colors.border }]} />
                    <TouchableOpacity onPress={handleBiometricAuth} disabled={isLoading} style={styles.altLoginBtn}>
                      <Feather name="aperture" size={16} color={colors.primary} />
                      <Text style={styles.altLoginText}>Biometria</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </View>
          )}

          <TouchableOpacity onPress={() => router.push("/register")} style={styles.registerContainer} disabled={isLoading}>
            <Text style={styles.registerText}>Não tem conta? <Text style={styles.registerTextBold}> Cadastre-se</Text></Text>
          </TouchableOpacity>
          
        </ScrollView>
      </KeyboardAvoidingView>
      
      <CustomAlert visible={alertConfig.visible} title={alertConfig.title} message={alertConfig.message} type={alertConfig.type} onClose={alertConfig.onClose} />
    </View>
  );
}