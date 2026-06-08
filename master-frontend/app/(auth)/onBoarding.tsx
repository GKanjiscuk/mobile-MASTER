import { apiFetch } from "@/services/api";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useMemo, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CustomAlert } from "../../components/ui/CustomAlert";
import { useThemeColors } from "../../hooks/use-theme-colors";
import { getStyles } from "../../styles/onboarding.styles";

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors(); 
  const styles = useMemo(() => getStyles(colors), [colors]); 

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
      
      
      const response = await apiFetch("/users/onboarding", { method: "PUT", body: JSON.stringify({ monthlyIncome: incomeValue, primaryGoal: goal }) });
      if (!response.ok) throw new Error("Erro ao salvar perfil");
      await SecureStore.setItemAsync("master_user_income", incomeValue.toString());

      
      try {
        
        const catRes = await apiFetch("/categories", { method: "GET" });
        let categoryId = null;
        if (catRes.ok) {
          const cats = await catRes.json();
          
          const rendaCat = cats.find((c: any) => c.name.toLowerCase().includes("renda") || c.name.toLowerCase().includes("salário"));
          if (rendaCat) categoryId = rendaCat.id;
        }

        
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
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 40) }]}>
      
      {/* Barra de Progresso Superior */}
      <View style={styles.progressContainer}>
        <View style={[styles.progressTrack, styles.progressActive]} />
        <View style={[styles.progressTrack, step === 2 ? styles.progressActive : styles.progressInactive]} />
      </View>

      <KeyboardAvoidingView style={styles.keyboardAvoiding} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView 
          contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom + 20, 48) }]} 
          showsVerticalScrollIndicator={false} 
          bounces={false}
        >
          {step === 1 && (
            <View style={styles.stepContainer}>
              <View style={styles.headerBox}>
                <Text style={styles.title}>Qual a sua renda mensal?</Text>
                <Text style={styles.subtitle}>Utilizamos este valor para calcular automaticamente as sugestões de orçamento.</Text>
              </View>

              <View style={styles.inputWrapper}>
                <Text style={styles.currencySymbol}>R$</Text>
                <TextInput 
                  style={styles.input} 
                  placeholder="0,00" 
                  placeholderTextColor="#8E8E93" 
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
                style={[styles.button, styles.buttonMarginTop, income ? styles.buttonActive : styles.buttonDisabled]}
              >
                <Text style={styles.buttonText}>Continuar</Text>
              </TouchableOpacity>
            </View>
          )}

          {step === 2 && (
            <View style={styles.step2Container}>
              <View>
                <View style={styles.step2Header}>
                  <TouchableOpacity onPress={() => setStep(1)} style={styles.backButton}>
                    <Feather name="arrow-left" size={20} color={colors.textMain} />
                  </TouchableOpacity>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.step2Title}>Qual o seu principal objetivo?</Text>
                  </View>
                </View>

                <View style={[styles.goalsList, { opacity: isLoading ? 0.5 : 1 }]} pointerEvents={isLoading ? "none" : "auto"}>
                  {goals.map((item) => {
                    const isSelected = goal === item.id;
                    return (
                      <TouchableOpacity 
                        key={item.id} 
                        onPress={() => setGoal(item.id)} 
                        activeOpacity={0.7} 
                        style={[styles.goalCard, isSelected ? styles.goalCardSelected : styles.goalCardUnselected]}
                      >
                        <View style={[styles.goalIconBox, isSelected ? styles.goalIconBoxSelected : styles.goalIconBoxUnselected]}>
                          <Feather name={item.icon as any} size={20} color={isSelected ? colors.primary : colors.textMain} />
                        </View>
                        <View style={styles.goalTextContent}>
                          <Text style={isSelected ? styles.goalTitleSelected : styles.goalTitleUnselected}>{item.title}</Text>
                          <Text style={styles.goalDesc}>{item.desc}</Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.step2Footer}>
                <TouchableOpacity 
                  onPress={handleFinish} 
                  activeOpacity={0.85} 
                  disabled={isLoading || !goal} 
                  style={[styles.button, (isLoading || !goal) ? styles.buttonDisabled : styles.buttonActive]}
                >
                  {isLoading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Finalizar Perfil</Text>}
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