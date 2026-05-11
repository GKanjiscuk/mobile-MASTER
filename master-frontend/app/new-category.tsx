import React, { useState, useRef, useEffect } from "react";
import { View, Text, TextInput, TouchableOpacity, Platform, ScrollView, ActivityIndicator, Keyboard } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { CustomAlert } from "../components/ui/CustomAlert";
import { Input } from "../components/ui/Input";
import { useThemeColors } from "../hooks/use-theme-colors"; // <-- HOOK

const ICONS = ["shopping-bag", "coffee", "book", "home", "dollar-sign", "heart", "truck", "monitor", "headphones", "gift"] as const;
const COLORS = ["#FF9F0A", "#BF5AF2", "#32ADE6", "#00D6BA", "#FF453A", "#FFD60A", "#30D158", "#E5E5EA"];

export default function NewCategoryScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors(); // <-- INICIADO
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
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center justify-between px-6 py-4">
        {/* CORRIGIDO */}
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 bg-surface border border-border rounded-full items-center justify-center">
          <Feather name="x" size={20} color={colors.textMain} />
        </TouchableOpacity>
        <Text className="text-text-main text-[16px] font-bold">Nova Categoria</Text>
        <View className="w-10" /> 
      </View>

      <ScrollView ref={scrollViewRef} contentContainerClassName="flex-grow px-6" contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 24) + keyboardSpace }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View className="items-center mb-8 mt-4">
          <View className="w-20 h-20 rounded-full items-center justify-center border-4 mb-3" style={{ borderColor: selectedColor, backgroundColor: `${selectedColor}20` }}>
            <Feather name={selectedIcon as any} size={32} color={selectedColor} />
          </View>
          <Text className="text-text-main text-[18px] font-bold">{name || "Nome da Categoria"}</Text>
        </View>

        <Input label="Nome da Categoria" iconName="tag" placeholder="Ex: Assinaturas" value={name} onChangeText={setName} />

        <View className="mb-8 mt-4">
          <Text className="text-text-muted text-[10px] font-semibold tracking-[1px] mb-3 uppercase">Classificação</Text>
          <View className="gap-3">
            {/* CORRIGIDOS */}
            <TouchableOpacity onPress={() => setTaxonomy("ESSENTIAL")} className={`flex-row items-center p-4 rounded-2xl border ${taxonomy === "ESSENTIAL" ? "border-primary bg-primary/10" : "border-border bg-surface"}`}>
              <Feather name="shield" size={20} color={taxonomy === "ESSENTIAL" ? colors.primary : colors.textMuted} />
              <View className="ml-3 flex-1"><Text className={`text-[14px] font-bold ${taxonomy === "ESSENTIAL" ? "text-primary" : "text-text-main"}`}>Necessidade</Text><Text className="text-text-muted text-[11px] mt-0.5">Gastos fixos e essenciais para viver.</Text></View>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setTaxonomy("WANT")} className={`flex-row items-center p-4 rounded-2xl border ${taxonomy === "WANT" ? "border-[#BF5AF2] bg-[#BF5AF2]/10" : "border-border bg-surface"}`}>
              <Feather name="star" size={20} color={taxonomy === "WANT" ? "#BF5AF2" : colors.textMuted} />
              <View className="ml-3 flex-1"><Text className={`text-[14px] font-bold ${taxonomy === "WANT" ? "text-[#BF5AF2]" : "text-text-main"}`}>Desejo</Text><Text className="text-text-muted text-[11px] mt-0.5">Estilo de vida, lazer e supérfluos.</Text></View>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setTaxonomy("INVESTMENT")} className={`flex-row items-center p-4 rounded-2xl border ${taxonomy === "INVESTMENT" ? "border-[#0A84FF] bg-[#0A84FF]/10" : "border-border bg-surface"}`}>
              <Feather name="trending-up" size={20} color={taxonomy === "INVESTMENT" ? "#0A84FF" : colors.textMuted} />
              <View className="ml-3 flex-1"><Text className={`text-[14px] font-bold ${taxonomy === "INVESTMENT" ? "text-[#0A84FF]" : "text-text-main"}`}>Investimento</Text><Text className="text-text-muted text-[11px] mt-0.5">Poupança, ações e quitação de dívidas.</Text></View>
            </TouchableOpacity>
          </View>
        </View>

        <View className="mb-6">
          <Text className="text-text-muted text-[10px] font-semibold tracking-[1px] mb-3 uppercase">Escolha um ícone</Text>
          <View className="flex-row flex-wrap gap-3">
            {ICONS.map(icon => (
              <TouchableOpacity key={icon} onPress={() => setSelectedIcon(icon)} className={`w-12 h-12 rounded-2xl items-center justify-center border ${selectedIcon === icon ? "border-primary bg-primary/10" : "border-border bg-surface"}`}>
                {/* CORRIGIDO */}
                <Feather name={icon as any} size={20} color={selectedIcon === icon ? colors.primary : colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View className="mb-8">
          <Text className="text-text-muted text-[10px] font-semibold tracking-[1px] mb-3 uppercase">Escolha uma cor</Text>
          <View className="flex-row flex-wrap gap-3">
            {COLORS.map(color => (
              <TouchableOpacity key={color} onPress={() => setSelectedColor(color)} className={`w-10 h-10 rounded-full border-4 ${selectedColor === color ? "border-text-main" : "border-transparent"}`} style={{ backgroundColor: color }} />
            ))}
          </View>
        </View>

        <View className="mb-10">
          <Text className="text-text-muted text-[10px] font-semibold tracking-[1px] mb-2 uppercase">Limite de Orçamento (Mensal)</Text>
          <View className="flex-row items-center bg-surface border border-border rounded-2xl px-4 h-14">
            <Text className="text-text-main text-[15px] font-bold mr-2">R$</Text>
            <TextInput value={budgetLimitStr} onChangeText={handleBudgetChange} keyboardType="numeric" className="flex-1 text-text-main text-[15px]" maxLength={10} onFocus={() => { setTimeout(() => { scrollViewRef.current?.scrollToEnd({ animated: true }); }, 200); }} />
          </View>
        </View>

        <TouchableOpacity onPress={handleSave} disabled={isLoading} activeOpacity={0.8} className={`h-14 rounded-2xl items-center justify-center shadow-lg mb-8 ${isLoading ? "bg-primary/50" : "bg-primary"}`}>
          {isLoading ? <ActivityIndicator color="#FFFFFF" /> : <Text className="text-white text-[16px] font-bold tracking-[0.5px]">Criar Categoria</Text>}
        </TouchableOpacity>
      </ScrollView>

      <CustomAlert visible={alertConfig.visible} title={alertConfig.title} message={alertConfig.message} type={alertConfig.type} onClose={alertConfig.onClose} />
    </View>
  );
}