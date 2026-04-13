import React, { useState, useRef, useEffect } from "react";
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  Platform, 
  ScrollView,
  ActivityIndicator,
  Keyboard
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { CustomAlert } from "../components/ui/CustomAlert";
import { Input } from "../components/ui/Input";

const ICONS = ["shopping-bag", "coffee", "book", "home", "dollar-sign", "heart", "truck", "monitor", "headphones", "gift"] as const;
const COLORS = ["#FF9F0A", "#BF5AF2", "#32ADE6", "#00D6BA", "#FF453A", "#FFD60A", "#30D158", "#E5E5EA"];

export default function NewCategoryScreen() {
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef<ScrollView>(null);
  
  const [name, setName] = useState("");
  const [selectedIcon, setSelectedIcon] = useState<string>(ICONS[0]);
  const [selectedColor, setSelectedColor] = useState<string>(COLORS[0]);
  const [taxonomy, setTaxonomy] = useState<"ESSENTIAL" | "WANT" | "INVESTMENT">("ESSENTIAL");
  const [budgetLimitStr, setBudgetLimitStr] = useState("0,00");
  const [isLoading, setIsLoading] = useState(false);
  
  
  const [keyboardSpace, setKeyboardSpace] = useState(0);

  const [alertConfig, setAlertConfig] = useState({
    visible: false, title: "", message: "", type: "error" as "success" | "error" | "warning", onClose: () => {}
  });

  
  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSubscription = Keyboard.addListener(showEvent, (e) => {
      setKeyboardSpace(e.endCoordinates.height);
    });
    const hideSubscription = Keyboard.addListener(hideEvent, () => {
      setKeyboardSpace(0);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const showAlert = (title: string, message: string, type: "success" | "error" | "warning", onClose = () => setAlertConfig(prev => ({ ...prev, visible: false }))) => {
    setAlertConfig({ visible: true, title, message, type, onClose });
  };

  const handleBudgetChange = (text: string) => {
    const numericValue = text.replace(/\D/g, "");
    if (numericValue.length === 0) {
      setBudgetLimitStr("0,00");
      return;
    }
    const floatValue = parseInt(numericValue, 10) / 100;
    setBudgetLimitStr(floatValue.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  };

  const handleSave = async () => {
    if (!name.trim()) {
      showAlert("Aviso", "O nome da categoria é obrigatório.", "warning");
      return;
    }

    const budgetLimit = parseFloat(budgetLimitStr.replace(/\./g, "").replace(",", "."));

    setIsLoading(true);

    try {
      const token = await SecureStore.getItemAsync("master_jwt_token");
      const API_URL = process.env.EXPO_PUBLIC_API_URL;

      const isEssential = taxonomy === "ESSENTIAL";
      
      let finalName = name.trim();
      if (taxonomy === "INVESTMENT" && !finalName.toLowerCase().includes("investimento")) {
        finalName += " (Investimento)";
      }

      const payload = {
        name: finalName,
        icon: selectedIcon,
        color: selectedColor,
        isEssential: isEssential,
        budgetLimit: budgetLimit > 0 ? budgetLimit : null 
      };

      const response = await fetch(`${API_URL}/categories`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) throw new Error("Erro ao salvar categoria");

      showAlert("Sucesso!", "Categoria criada com sucesso.", "success", () => {
        setAlertConfig(prev => ({ ...prev, visible: false }));
        router.back(); 
      });

    } catch (error) {
      showAlert("Erro", "Não foi possível conectar ao servidor.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#0D0D0D", paddingTop: insets.top }}>

      <View className="flex-row items-center justify-between px-6 py-4">
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 bg-[#1C1C1E] border border-[#2C2C2E] rounded-full items-center justify-center">
          <Feather name="x" size={20} color="#E5E5EA" />
        </TouchableOpacity>
        <Text className="text-[#E5E5EA] text-[16px] font-bold">Nova Categoria</Text>
        <View className="w-10" /> 
      </View>

      <ScrollView 
        ref={scrollViewRef}
        contentContainerClassName="flex-grow px-6" 
        
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 24) + keyboardSpace }} 
        showsVerticalScrollIndicator={false} 
        keyboardShouldPersistTaps="handled"
      >
        
        <View className="items-center mb-8 mt-4">
          <View className="w-20 h-20 rounded-full items-center justify-center border-4 mb-3" style={{ borderColor: selectedColor, backgroundColor: `${selectedColor}20` }}>
            <Feather name={selectedIcon as any} size={32} color={selectedColor} />
          </View>
          <Text className="text-[#E5E5EA] text-[18px] font-bold">{name || "Nome da Categoria"}</Text>
        </View>

        <Input label="Nome da Categoria" iconName="tag" placeholder="Ex: Assinaturas" value={name} onChangeText={setName} />

        <View className="mb-8 mt-4">
          <Text className="text-[#636366] text-[10px] font-semibold tracking-[1px] mb-3 uppercase">Classificação (50/30/20)</Text>
          <View className="gap-3">
            <TouchableOpacity onPress={() => setTaxonomy("ESSENTIAL")} className={`flex-row items-center p-4 rounded-2xl border ${taxonomy === "ESSENTIAL" ? "border-[#00D6BA] bg-[#00D6BA]/10" : "border-[#2C2C2E] bg-[#1C1C1E]"}`}>
              <Feather name="shield" size={20} color={taxonomy === "ESSENTIAL" ? "#00D6BA" : "#636366"} />
              <View className="ml-3 flex-1">
                <Text className={`text-[14px] font-bold ${taxonomy === "ESSENTIAL" ? "text-[#00D6BA]" : "text-[#E5E5EA]"}`}>Necessidade (50%)</Text>
                <Text className="text-[#636366] text-[11px] mt-0.5">Gastos fixos e essenciais para viver.</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setTaxonomy("WANT")} className={`flex-row items-center p-4 rounded-2xl border ${taxonomy === "WANT" ? "border-[#BF5AF2] bg-[#BF5AF2]/10" : "border-[#2C2C2E] bg-[#1C1C1E]"}`}>
              <Feather name="star" size={20} color={taxonomy === "WANT" ? "#BF5AF2" : "#636366"} />
              <View className="ml-3 flex-1">
                <Text className={`text-[14px] font-bold ${taxonomy === "WANT" ? "text-[#BF5AF2]" : "text-[#E5E5EA]"}`}>Desejo (30%)</Text>
                <Text className="text-[#636366] text-[11px] mt-0.5">Estilo de vida, lazer e supérfluos.</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setTaxonomy("INVESTMENT")} className={`flex-row items-center p-4 rounded-2xl border ${taxonomy === "INVESTMENT" ? "border-[#0A84FF] bg-[#0A84FF]/10" : "border-[#2C2C2E] bg-[#1C1C1E]"}`}>
              <Feather name="trending-up" size={20} color={taxonomy === "INVESTMENT" ? "#0A84FF" : "#636366"} />
              <View className="ml-3 flex-1">
                <Text className={`text-[14px] font-bold ${taxonomy === "INVESTMENT" ? "text-[#0A84FF]" : "text-[#E5E5EA]"}`}>Investimento (20%)</Text>
                <Text className="text-[#636366] text-[11px] mt-0.5">Poupança, ações e quitação de dívidas.</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        <View className="mb-6">
          <Text className="text-[#636366] text-[10px] font-semibold tracking-[1px] mb-3 uppercase">Escolha um ícone</Text>
          <View className="flex-row flex-wrap gap-3">
            {ICONS.map(icon => (
              <TouchableOpacity 
                key={icon} onPress={() => setSelectedIcon(icon)}
                className={`w-12 h-12 rounded-2xl items-center justify-center border ${selectedIcon === icon ? "border-[#00D6BA] bg-[#00D6BA]/10" : "border-[#2C2C2E] bg-[#1C1C1E]"}`}
              >
                <Feather name={icon as any} size={20} color={selectedIcon === icon ? "#00D6BA" : "#636366"} />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View className="mb-8">
          <Text className="text-[#636366] text-[10px] font-semibold tracking-[1px] mb-3 uppercase">Escolha uma cor</Text>
          <View className="flex-row flex-wrap gap-3">
            {COLORS.map(color => (
              <TouchableOpacity 
                key={color} onPress={() => setSelectedColor(color)}
                className={`w-10 h-10 rounded-full border-4 ${selectedColor === color ? "border-[#E5E5EA]" : "border-transparent"}`}
                style={{ backgroundColor: color }}
              />
            ))}
          </View>
        </View>

        <View className="mb-10">
          <Text className="text-[#636366] text-[10px] font-semibold tracking-[1px] mb-2 uppercase">Limite de Orçamento (Mensal)</Text>
          <View className="flex-row items-center bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl px-4 h-14">
            <Text className="text-[#4A4A4E] text-[15px] font-bold mr-2">R$</Text>
            <TextInput
              value={budgetLimitStr}
              onChangeText={handleBudgetChange}
              keyboardType="numeric"
              className="flex-1 text-[#E5E5EA] text-[15px]"
              maxLength={10}
              onFocus={() => {
                
                setTimeout(() => {
                  scrollViewRef.current?.scrollToEnd({ animated: true });
                }, 200);
              }}
            />
          </View>
        </View>

        <TouchableOpacity
          onPress={handleSave} disabled={isLoading} activeOpacity={0.8}
          className={`h-14 rounded-2xl items-center justify-center shadow-lg mb-8 ${isLoading ? "bg-[#00D6BA]/50" : "bg-[#00D6BA]"}`}
        >
          {isLoading ? <ActivityIndicator color="#0D0D0D" /> : <Text className="text-[#0D0D0D] text-[16px] font-bold tracking-[0.5px]">Criar Categoria</Text>}
        </TouchableOpacity>
      </ScrollView>

      <CustomAlert visible={alertConfig.visible} title={alertConfig.title} message={alertConfig.message} type={alertConfig.type} onClose={alertConfig.onClose} />
    </View>
  );
}