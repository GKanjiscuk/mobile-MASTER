import { Feather } from "@expo/vector-icons";
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { router, useFocusEffect } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemePreference, useThemeColors, useThemeConfig } from "../../hooks/use-theme-colors";
import { getStyles } from "../../styles/profile.styles";
import { NotificationsStore } from "../../utils/notifications-store"; // ✅ NOVO IMPORT

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true, 
    shouldShowList: true,   
  }),
});

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const { themePreference, setThemePreference } = useThemeConfig();

  const styles = useMemo(() => getStyles(colors), [colors]);

  const [userName, setUserName] = useState("Usuário");
  const [userPhone, setUserPhone] = useState("Sem telefone configurado");
  const [income, setIncome] = useState("0,00");
  const [incomeType, setIncomeType] = useState("Manual");
  const [isLoading, setIsLoading] = useState(true);

  const [isEditPhoneModalVisible, setEditPhoneModalVisible] = useState(false);
  const [editPhoneInput, setEditPhoneInput] = useState("");
  const [isUpdatingPhone, setIsUpdatingPhone] = useState(false);

  useEffect(() => {
    async function setupPushNotifications() {
      try {
        if (Platform.OS === 'android') {
          await Notifications.setNotificationChannelAsync('default', {
            name: 'default',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
          });
        }

        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;
        if (existingStatus !== 'granted') {
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }

        if (finalStatus !== 'granted') {
          console.warn('Permissão para notificações push negada.');
          return;
        }

        const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
        const pushTokenData = await Notifications.getExpoPushTokenAsync({ projectId });
        const token = pushTokenData.data;

        const jwt = await SecureStore.getItemAsync("master_jwt_token");
        const API_URL = process.env.EXPO_PUBLIC_API_URL;

        if (jwt && API_URL) {
          const response = await fetch(`${API_URL}/users/push-token`, {
            method: 'PUT',
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${jwt}`
            },
            body: JSON.stringify({ token })
          });

          if (response.ok) {
            console.log("Token Push guardado no backend:", token);
          }
        }
      } catch (error) {
        console.error("Erro ao configurar notificações Push:", error);
      }
    }

    setupPushNotifications();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [])
  );

  const loadProfile = async () => {
    try {
      setIsLoading(true);
      const name = await SecureStore.getItemAsync("master_user_name");
      const phone = await SecureStore.getItemAsync("master_user_phone");
      const storedIncome = await SecureStore.getItemAsync("master_user_income");
      const storedType = await SecureStore.getItemAsync("master_income_type");

      if (name) setUserName(name);
      if (phone) setUserPhone(phone);
      
      if (storedIncome) {
        setIncome(
          parseFloat(storedIncome).toLocaleString("pt-BR", {
            minimumFractionDigits: 2,
          })
        );
      }
      setIncomeType(storedType === "AUTO" ? "Automática" : "Manual");
    } catch (error) {
      console.error("Erro ao carregar perfil:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    await SecureStore.deleteItemAsync("master_jwt_token");
    await SecureStore.deleteItemAsync("master_user_name");
    await SecureStore.deleteItemAsync("master_user_phone");
    await SecureStore.deleteItemAsync("master_user_income");
    await SecureStore.deleteItemAsync("master_income_type");
    await SecureStore.deleteItemAsync("master_income_day");
    router.replace("/login");
  };

  const handleTestAlerts = async () => {
    if (!userPhone || userPhone === "Sem telefone configurado") {
      Alert.alert("Aviso", "Por favor, configure o seu número de telefone primeiro.");
      return;
    }

    try {
      const cleanPhone = userPhone.replace(/[\s()-]/g, '');
      const API_URL = process.env.EXPO_PUBLIC_API_URL;
      const token = await SecureStore.getItemAsync("master_jwt_token");

      const response = await fetch(`${API_URL}/test-sms?phone=${encodeURIComponent(cleanPhone)}`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });

      if (response.ok) {
        Alert.alert("Sucesso!", "Alertas (SMS e Notificação Push) disparados! Veja o seu telemóvel.");
        // ✅ Salva no histórico local!
        await NotificationsStore.add("Alerta de Teste", "O SMS e o Push foram disparados com sucesso para o teu telemóvel!", "success");
      } else {
        Alert.alert("Erro", "Falha ao disparar. Verifique o terminal do Spring Boot.");
      }
    } catch (error) {
      Alert.alert("Erro de Conexão", "Não foi possível conectar ao servidor Java.");
    }
  };

  const handleUpdatePhone = async () => {
    if (!editPhoneInput.trim()) {
      Alert.alert("Aviso", "O número de telefone não pode estar vazio.");
      return;
    }

    try {
      setIsUpdatingPhone(true);
      const token = await SecureStore.getItemAsync("master_jwt_token");
      const API_URL = process.env.EXPO_PUBLIC_API_URL;

      const response = await fetch(`${API_URL}/users/onboarding`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          phoneNumber: editPhoneInput
        })
      });

      if (response.ok) {
        await SecureStore.setItemAsync("master_user_phone", editPhoneInput);
        setUserPhone(editPhoneInput);
        setEditPhoneModalVisible(false);
      } else {
        throw new Error("Erro na API");
      }
    } catch (error) {
      Alert.alert("Erro", "Não foi possível atualizar o número. Tente novamente.");
    } finally {
      setIsUpdatingPhone(false);
    }
  };

  const openPhoneEditModal = () => {
    setEditPhoneInput(userPhone === "Sem telefone configurado" ? "" : userPhone);
    setEditPhoneModalVisible(true);
  };

  const ThemeOption = ({ label, value, icon }: { label: string, value: ThemePreference, icon: any }) => {
    const isActive = themePreference === value;
    return (
      <TouchableOpacity 
        onPress={() => setThemePreference(value)}
        style={[styles.themeOptionBtn, isActive && styles.themeOptionBtnActive]}
      >
        <Feather name={icon} size={20} color={isActive ? colors.primary : colors.textMuted} />
        <Text style={[styles.themeOptionLabel, isActive && styles.themeOptionLabelActive]}>
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Perfil</Text>
        </View>

        <View style={styles.userCard}>
          <View style={styles.avatar}>
            <Feather name="user" size={26} color={colors.primary} />
          </View>
          <View>
            <Text style={styles.userSubtitle}>Conta MASTER</Text>
            <Text style={styles.userName}>{userName}</Text>
            
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
              <Text style={{ color: colors.textMuted, fontSize: 13 }}>
                {userPhone}
              </Text>
              <TouchableOpacity onPress={openPhoneEditModal} style={{ marginLeft: 8, padding: 4 }}>
                <Feather name="edit-2" size={14} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Aparência</Text>
          <Text style={styles.sectionDesc}>Escolha como deseja visualizar o aplicativo.</Text>
          
          <View style={styles.themeGrid}>
            <ThemeOption label="Claro" value="light" icon="sun" />
            <ThemeOption label="Escuro" value="dark" icon="moon" />
            <ThemeOption label="Sistema" value="system" icon="smartphone" />
            <ThemeOption label="Automático" value="auto" icon="aperture" />
          </View>

          {themePreference === 'auto' && (
            <Text style={styles.sensorHint}>
              No modo Automático, o tema muda consoante a luz ambiente utilizando o sensor do dispositivo.
            </Text>
          )}
        </View>

        <View style={styles.menuContainer}>
          
          <TouchableOpacity
            onPress={() => router.push("/income-settings")}
            activeOpacity={0.7}
            style={[styles.menuButton, styles.menuButtonBorder]}
          >
            <View style={styles.menuContent}>
              <View style={[styles.menuIconWrapper, { backgroundColor: colors.primary + '1A' }]}>
                <Feather name="dollar-sign" size={20} color={colors.primary} />
              </View>
              <View style={styles.menuTextContainer}>
                <Text style={styles.menuButtonTitle}>Renda e Injeção</Text>
                {isLoading ? (
                  <ActivityIndicator size="small" color={colors.textMuted} style={{ alignSelf: 'flex-start', marginTop: 4 }} />
                ) : (
                  <Text style={styles.menuButtonSubtitle}>
                    R$ {income} • {incomeType}
                  </Text>
                )}
              </View>
            </View>
            <Feather name="chevron-right" size={20} color={colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: "/setup-pattern",
                params: { update: "true" },
              })
            }
            activeOpacity={0.7}
            style={[styles.menuButton, styles.menuButtonBorder]}
          >
            <View style={styles.menuContent}>
              <View style={styles.menuIconWrapperStandard}>
                <Feather name="lock" size={18} color={colors.textMain} />
              </View>
              <View>
                <Text style={styles.menuButtonTitle}>Segurança</Text>
                <Text style={styles.menuButtonSubtitle}>Alterar padrão de acesso</Text>
              </View>
            </View>
            <Feather name="chevron-right" size={20} color={colors.textMuted} />
          </TouchableOpacity>

          {/* ✅ BOTÃO DE NOTIFICAÇÕES ATUALIZADO */}
          <TouchableOpacity
            onPress={() => router.push("/notifications")}
            activeOpacity={0.7}
            style={[styles.menuButton, styles.menuButtonBorder]}
          >
            <View style={styles.menuContent}>
              <View style={styles.menuIconWrapperStandard}>
                <Feather name="bell" size={18} color={colors.textMain} />
              </View>
              <View>
                <Text style={styles.menuButtonTitle}>Notificações</Text>
                <Text style={styles.menuButtonSubtitle}>Histórico de alertas e avisos</Text>
              </View>
            </View>
            <Feather name="chevron-right" size={20} color={colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleTestAlerts}
            activeOpacity={0.7}
            style={[styles.menuButton, { backgroundColor: colors.primary + '1A' }]}
          >
            <View style={styles.menuContent}>
              <View style={[styles.menuIconWrapperStandard, { backgroundColor: 'transparent' }]}>
                <Feather name="radio" size={18} color={colors.primary} />
              </View>
              <View>
                <Text style={[styles.menuButtonTitle, { color: colors.primary }]}>Testar Alertas da App</Text>
                <Text style={styles.menuButtonSubtitle}>Dispara um SMS e uma Notificação Push</Text>
              </View>
            </View>
            <Feather name="send" size={20} color={colors.primary} />
          </TouchableOpacity>

        </View>

        <TouchableOpacity
          onPress={handleLogout}
          activeOpacity={0.8}
          style={styles.logoutButton}
        >
          <Feather name="log-out" size={18} color="#FFFFFF" />
          <Text style={styles.logoutText}>
            Sair da Conta
          </Text>
        </TouchableOpacity>

        <Text style={styles.versionText}>
          MASTER App • Versão 1.0.0
        </Text>
      </ScrollView>

      <Modal
        visible={isEditPhoneModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setEditPhoneModalVisible(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 24 }}>
          <View style={{ backgroundColor: colors.surface, padding: 24, borderRadius: 16, borderWidth: 1, borderColor: colors.border }}>
            <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.textMain, marginBottom: 8 }}>Editar Telemóvel</Text>
            <Text style={{ fontSize: 14, color: colors.textMuted, marginBottom: 20 }}>
              Insira o número com DDI e DDD (ex: +55 11 99999-9999) para garantir o envio correto dos SMS.
            </Text>

            <TextInput
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 12,
                padding: 14,
                color: colors.textMain,
                fontSize: 16,
                backgroundColor: colors.background,
                marginBottom: 24
              }}
              value={editPhoneInput}
              onChangeText={setEditPhoneInput}
              keyboardType="phone-pad"
              placeholder="+55 (11) 99999-9999"
              placeholderTextColor={colors.textMuted}
            />

            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 12 }}>
              <TouchableOpacity 
                onPress={() => setEditPhoneModalVisible(false)} 
                disabled={isUpdatingPhone}
                style={{ paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8 }}
              >
                <Text style={{ color: colors.textMuted, fontWeight: '600' }}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                onPress={handleUpdatePhone} 
                disabled={isUpdatingPhone} 
                style={{ backgroundColor: colors.primary, paddingVertical: 10, paddingHorizontal: 20, borderRadius: 8, minWidth: 100, alignItems: 'center' }}
              >
                {isUpdatingPhone ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={{ color: '#fff', fontWeight: 'bold' }}>Guardar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </View>
  );
}