import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Keyboard, Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CustomAlert } from "../../components/ui/CustomAlert";
import { Input } from "../../components/ui/Input";
import { useThemeColors } from "../../hooks/use-theme-colors";
import { getStyles } from "../../styles/new-category.styles";

const ICONS = ["shopping-bag", "coffee", "book", "home", "dollar-sign", "heart", "truck", "monitor", "headphones", "gift"] as const;
const COLORS = ["#FF9F0A", "#BF5AF2", "#32ADE6", "#00D6BA", "#FF453A", "#FFD60A", "#30D158", "#E5E5EA"];

export default function NewCategoryScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const styles = useMemo(() => getStyles(colors), [colors]); 
  const scrollViewRef = useRef<ScrollView>(null);
  
  const [name, setName] = useState("");
  const [selectedIcon, setSelectedIcon] = useState<string>(ICONS[0]);
  const [selectedColor, setSelectedColor] = useState<string>(COLORS[0]);
  const [taxonomy, setTaxonomy] = useState<"ESSENTIAL" | "WANT" | "INVESTMENT">("ESSENTIAL");
  const [budgetLimitStr, setBudgetLimitStr] = useState("0,00");
  const [isLoading, setIsLoading] = useState(false);
  const [keyboardSpace, setKeyboardSpace] = useState(0);

  const [alertConfig, setAlertConfig] = useState({ visible: false, title: "", message: "", type: "error" as "success" | "error" | "warning", onClose: () => {} });

  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const showSub = Keyboard.addListener(showEvent, (e) => setKeyboardSpace(e.endCoordinates.height));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardSpace(0));
    return () => { showSub.remove(); hideSub.remove(); };
  }, []);

  const showAlert = (title: string, message: string, type: "success" | "error" | "warning", onClose = () => setAlertConfig(prev => ({ ...prev, visible: false }))) => {
    setAlertConfig({ visible: true, title, message, type, onClose });
  };

  const handleBudgetChange = (text: string) => {
    const num = text.replace(/\D/g, "");
    if (num.length === 0) return setBudgetLimitStr("0,00");
    setBudgetLimitStr((parseInt(num, 10) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  };

  const handleSave = async () => {
    if (!name.trim()) return showAlert("Aviso", "O nome da categoria é obrigatório.", "warning");
    setIsLoading(true);
    try {
      const token = await SecureStore.getItemAsync("master_jwt_token");
      const budgetLimit = parseFloat(budgetLimitStr.replace(/\./g, "").replace(",", "."));
      let finalName = name.trim();
      if (taxonomy === "INVESTMENT" && !finalName.toLowerCase().includes("investimento")) finalName += " (Investimento)";
      
      const payload = { name: finalName, icon: selectedIcon, color: selectedColor, isEssential: taxonomy === "ESSENTIAL", budgetLimit: budgetLimit > 0 ? budgetLimit : null };
      const res = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/categories`, { method: "POST", headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` }, body: JSON.stringify(payload) });
      if (!res.ok) throw new Error("Erro");
      showAlert("Sucesso!", "Categoria criada.", "success", () => { setAlertConfig(p => ({ ...p, visible: false })); router.back(); });
    } catch (error) { showAlert("Erro", "Não foi possível conectar ao servidor.", "error"); } 
    finally { setIsLoading(false); }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeButton}>
          <Feather name="x" size={20} color={colors.textMain} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Nova Categoria</Text>
        <View style={styles.headerSpacer} /> 
      </View>

      <ScrollView 
        ref={scrollViewRef} 
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingBottom: Math.max(insets.bottom, 24) + keyboardSpace }} 
        showsVerticalScrollIndicator={false} 
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.previewContainer}>
          <View style={[styles.previewIconBox, { borderColor: selectedColor, backgroundColor: `${selectedColor}20` }]}>
            <Feather name={selectedIcon as any} size={32} color={selectedColor} />
          </View>
          <Text style={styles.previewText}>{name || "Nome da Categoria"}</Text>
        </View>

        <Input label="Nome da Categoria" iconName="tag" placeholder="Ex: Assinaturas" value={name} onChangeText={setName} />

        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Classificação</Text>
          <View style={styles.taxonomyGroup}>
            
            <TouchableOpacity 
              onPress={() => setTaxonomy("ESSENTIAL")} 
              style={[styles.taxonomyCard, { borderColor: taxonomy === "ESSENTIAL" ? colors.primary : colors.border, backgroundColor: taxonomy === "ESSENTIAL" ? colors.primary + '1A' : colors.surface }]}
            >
              <Feather name="shield" size={20} color={taxonomy === "ESSENTIAL" ? colors.primary : colors.textMuted} />
              <View style={styles.taxonomyTextWrapper}>
                <Text style={[styles.taxonomyTitle, { color: taxonomy === "ESSENTIAL" ? colors.primary : colors.textMain }]}>Necessidade</Text>
                <Text style={styles.taxonomySubtitle}>Gastos fixos e essenciais para viver.</Text>
              </View>
            </TouchableOpacity>
            
            <TouchableOpacity 
              onPress={() => setTaxonomy("WANT")} 
              style={[styles.taxonomyCard, { borderColor: taxonomy === "WANT" ? "#BF5AF2" : colors.border, backgroundColor: taxonomy === "WANT" ? "#BF5AF21A" : colors.surface }]}
            >
              <Feather name="star" size={20} color={taxonomy === "WANT" ? "#BF5AF2" : colors.textMuted} />
              <View style={styles.taxonomyTextWrapper}>
                <Text style={[styles.taxonomyTitle, { color: taxonomy === "WANT" ? "#BF5AF2" : colors.textMain }]}>Desejo</Text>
                <Text style={styles.taxonomySubtitle}>Estilo de vida, lazer e supérfluos.</Text>
              </View>
            </TouchableOpacity>
            
            <TouchableOpacity 
              onPress={() => setTaxonomy("INVESTMENT")} 
              style={[styles.taxonomyCard, { borderColor: taxonomy === "INVESTMENT" ? "#0A84FF" : colors.border, backgroundColor: taxonomy === "INVESTMENT" ? "#0A84FF1A" : colors.surface }]}
            >
              <Feather name="trending-up" size={20} color={taxonomy === "INVESTMENT" ? "#0A84FF" : colors.textMuted} />
              <View style={styles.taxonomyTextWrapper}>
                <Text style={[styles.taxonomyTitle, { color: taxonomy === "INVESTMENT" ? "#0A84FF" : colors.textMain }]}>Investimento</Text>
                <Text style={styles.taxonomySubtitle}>Poupança, ações e quitação de dívidas.</Text>
              </View>
            </TouchableOpacity>

          </View>
        </View>

        <View style={{ marginBottom: 24 }}>
          <Text style={styles.sectionTitle}>Escolha um ícone</Text>
          <View style={styles.iconGrid}>
            {ICONS.map(icon => (
              <TouchableOpacity 
                key={icon} 
                onPress={() => setSelectedIcon(icon)} 
                style={[styles.iconButton, { borderColor: selectedIcon === icon ? colors.primary : colors.border, backgroundColor: selectedIcon === icon ? colors.primary + '1A' : colors.surface }]}
              >
                <Feather name={icon as any} size={20} color={selectedIcon === icon ? colors.primary : colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={{ marginBottom: 32 }}>
          <Text style={styles.sectionTitle}>Escolha uma cor</Text>
          <View style={styles.colorGrid}>
            {COLORS.map(color => (
              <TouchableOpacity 
                key={color} 
                onPress={() => setSelectedColor(color)} 
                style={[styles.colorButton, { backgroundColor: color, borderColor: selectedColor === color ? colors.textMain : "transparent" }]} 
              />
            ))}
          </View>
        </View>

        <View style={styles.budgetContainer}>
          <Text style={styles.sectionTitle}>Limite de Orçamento (Mensal)</Text>
          <View style={styles.budgetInputWrapper}>
            <Text style={styles.budgetCurrency}>R$</Text>
            <TextInput 
              value={budgetLimitStr} 
              onChangeText={handleBudgetChange} 
              keyboardType="numeric" 
              style={styles.budgetInput} 
              maxLength={10} 
              onFocus={() => { setTimeout(() => { scrollViewRef.current?.scrollToEnd({ animated: true }); }, 200); }} 
            />
          </View>
        </View>

        <TouchableOpacity 
          onPress={handleSave} 
          disabled={isLoading} 
          activeOpacity={0.8} 
          style={[styles.saveButton, { backgroundColor: isLoading ? colors.primary + '80' : colors.primary }]}
        >
          {isLoading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveButtonText}>Criar Categoria</Text>}
        </TouchableOpacity>
      </ScrollView>

      <CustomAlert visible={alertConfig.visible} title={alertConfig.title} message={alertConfig.message} type={alertConfig.type} onClose={alertConfig.onClose} />
    </View>
  );
}