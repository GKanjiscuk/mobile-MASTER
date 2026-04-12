import React, { useState } from "react";
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  KeyboardAvoidingView, 
  Platform, 
  ScrollView,
  ActivityIndicator,
  Switch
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
  
  const [name, setName] = useState("");
  const [selectedIcon, setSelectedIcon] = useState<string>(ICONS[0]);
  const [selectedColor, setSelectedColor] = useState<string>(COLORS[0]);
  const [isEssential, setIsEssential] = useState(true);
  const [budgetLimitStr, setBudgetLimitStr] = useState("0,00");
  
  const [isLoading, setIsLoading] = useState(false);
  const [alertConfig, setAlertConfig] = useState({
    visible: false, title: "", message: "", type: "error" as "success" | "error" | "warning", onClose: () => {}
  });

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

      const payload = {
        name: name.trim(),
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

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1">
        <ScrollView contentContainerClassName="px-6 pb-8" showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          
          {/* PREVIEW DA CATEGORIA (Ao Vivo) */}
          <View className="items-center mb-8 mt-4">
            <View className="w-20 h-20 rounded-full items-center justify-center border-4 mb-3" style={{ borderColor: selectedColor, backgroundColor: `${selectedColor}20` }}>
              <Feather name={selectedIcon as any} size={32} color={selectedColor} />
            </View>
            <Text className="text-[#E5E5EA] text-[18px] font-bold">{name || "Nome da Categoria"}</Text>
          </View>

          <Input label="Nome da Categoria" iconName="tag" placeholder="Ex: Assinaturas" value={name} onChangeText={setName} />

          {/* ÍCONES */}
          <View className="mb-6 mt-2">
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

          {/* CORES */}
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

          {/* ESSENCIAL (Toggle) */}
          <View className="flex-row items-center justify-between bg-[#1C1C1E] p-4 rounded-2xl border border-[#2C2C2E] mb-4">
            <View className="flex-1 pr-4">
              <Text className="text-[#E5E5EA] text-[15px] font-bold">Despesa Essencial?</Text>
              <Text className="text-[#636366] text-[12px] mt-1">Marque se for vital (ex: Moradia, Água).</Text>
            </View>
            <Switch 
              value={isEssential} onValueChange={setIsEssential}
              trackColor={{ false: "#2C2C2E", true: "#00D6BA" }}
              thumbColor={Platform.OS === "ios" ? "#FFFFFF" : isEssential ? "#FFFFFF" : "#636366"}
            />
          </View>

          {/* LIMITE DE ORÇAMENTO (Opcional) */}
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
              />
            </View>
          </View>

          {/* BOTÃO SALVAR */}
          <TouchableOpacity
            onPress={handleSave} disabled={isLoading} activeOpacity={0.8}
            className={`h-14 rounded-2xl items-center justify-center shadow-lg ${isLoading ? "bg-[#00D6BA]/50" : "bg-[#00D6BA]"}`}
          >
            {isLoading ? <ActivityIndicator color="#0D0D0D" /> : <Text className="text-[#0D0D0D] text-[16px] font-bold tracking-[0.5px]">Criar Categoria</Text>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <CustomAlert visible={alertConfig.visible} title={alertConfig.title} message={alertConfig.message} type={alertConfig.type} onClose={alertConfig.onClose} />
    </View>
  );
}