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

import { CustomAlert } from "../components/ui/CustomAlert";
import { Input } from "../components/ui/Input";
import { useThemeColors } from "../hooks/use-theme-colors";
import { apiFetch } from "@/services/api";

const ICONS = ["target", "shield", "send", "home", "truck", "heart", "briefcase", "gift"] as const;
const COLORS = ["#00D6BA", "#BF5AF2", "#32ADE6", "#FF9F0A", "#FF453A", "#FFD60A", "#30D158", "#8E8E93"];

export default function NewGoalScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const scrollViewRef = useRef<ScrollView>(null);
  
  const [title, setTitle] = useState("");
  const [targetAmountStr, setTargetAmountStr] = useState("0,00");
  const [deadline, setDeadline] = useState("");
  const [selectedIcon, setSelectedIcon] = useState<string>(ICONS[0]);
  const [selectedColor, setSelectedColor] = useState<string>(COLORS[0]);
  
  const [isLoading, setIsLoading] = useState(false);
  const [keyboardSpace, setKeyboardSpace] = useState(0);

  const [alertConfig, setAlertConfig] = useState({
    visible: false, title: "", message: "", type: "error" as "success" | "error" | "warning", onClose: () => {}
  });

  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSubscription = Keyboard.addListener(showEvent, (e) => setKeyboardSpace(e.endCoordinates.height));
    const hideSubscription = Keyboard.addListener(hideEvent, () => setKeyboardSpace(0));

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const showAlert = (title: string, message: string, type: "success" | "error" | "warning", onClose = () => setAlertConfig(prev => ({ ...prev, visible: false }))) => {
    setAlertConfig({ visible: true, title, message, type, onClose });
  };

  const handleAmountChange = (text: string) => {
    const numericValue = text.replace(/\D/g, "");
    if (numericValue.length === 0) {
      setTargetAmountStr("0,00");
      return;
    }
    const floatValue = parseInt(numericValue, 10) / 100;
    setTargetAmountStr(floatValue.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  };

  const handleSave = async () => {
    if (!title.trim()) return showAlert("Aviso", "Dê um nome para a sua meta.", "warning");
    
    const numericAmount = parseFloat(targetAmountStr.replace(/\./g, "").replace(",", "."));
    if (numericAmount <= 0) return showAlert("Aviso", "O valor alvo deve ser maior que zero.", "warning");

    setIsLoading(true);

    try {
      // Chamada real para o seu backend Java
      const response = await apiFetch("/goals", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          targetAmount: numericAmount,
          deadline: deadline.trim() || null,
          icon: selectedIcon,
          color: selectedColor
        })
      });

      if (!response.ok) throw new Error("Erro ao criar meta no servidor");

      showAlert("Sucesso!", "Meta criada com sucesso.", "success", () => {
        setAlertConfig(prev => ({ ...prev, visible: false }));
        router.back(); 
      });

    } catch (error) {
      console.error(error);
      showAlert("Erro", "Não foi possível salvar a meta. Verifique a conexão.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      
      {/* HEADER */}
      <View className="flex-row items-center justify-between px-6 py-4">
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 bg-surface border border-border rounded-full items-center justify-center">
          <Feather name="x" size={20} color={colors.textMain} />
        </TouchableOpacity>
        <Text className="text-text-main text-[16px] font-bold">Nova Meta</Text>
        <View className="w-10" /> 
      </View>

      <ScrollView 
        ref={scrollViewRef}
        contentContainerClassName="flex-grow px-6" 
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 24) + keyboardSpace }} 
        showsVerticalScrollIndicator={false} 
        keyboardShouldPersistTaps="handled"
      >
        
        {/* PREVIEW DA META */}
        <View className="items-center mb-8 mt-4">
          <View className="w-20 h-20 rounded-full items-center justify-center border-4 mb-3" style={{ borderColor: selectedColor, backgroundColor: `${selectedColor}20` }}>
            <Feather name={selectedIcon as any} size={32} color={selectedColor} />
          </View>
          <Text className="text-text-main text-[18px] font-bold">{title || "Nome da Meta"}</Text>
          <Text className="text-text-muted text-[14px] mt-1 font-medium">
            Alvo: R$ {targetAmountStr}
          </Text>
        </View>

        <Input 
          label="Nome da Meta" 
          iconName="target" 
          placeholder="Ex: Viagem de Férias" 
          value={title} 
          onChangeText={setTitle} 
        />

        <View className="mb-4">
          <Text className="text-text-muted text-[10px] font-semibold tracking-[1px] mb-2 uppercase">Valor Alvo (O que deseja juntar)</Text>
          <View className="flex-row items-center bg-surface border border-border rounded-2xl px-4 h-14">
            <Text className="text-text-main text-[15px] font-bold mr-2">R$</Text>
            <TextInput
              value={targetAmountStr}
              onChangeText={handleAmountChange}
              keyboardType="numeric"
              className="flex-1 text-text-main text-[15px] font-bold"
              maxLength={12}
            />
          </View>
        </View>

        <Input 
          label="Prazo Limite (Opcional)" 
          iconName="calendar" 
          placeholder="Ex: Dez 2026" 
          value={deadline} 
          onChangeText={setDeadline} 
        />

        <View className="mb-6 mt-4">
          <Text className="text-text-muted text-[10px] font-semibold tracking-[1px] mb-3 uppercase">Escolha um ícone</Text>
          <View className="flex-row flex-wrap gap-3">
            {ICONS.map(icon => (
              <TouchableOpacity 
                key={icon} onPress={() => setSelectedIcon(icon)}
                className={`w-12 h-12 rounded-2xl items-center justify-center border ${selectedIcon === icon ? "border-primary bg-primary/10" : "border-border bg-surface"}`}
              >
                <Feather name={icon as any} size={20} color={selectedIcon === icon ? colors.primary : colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View className="mb-10">
          <Text className="text-text-muted text-[10px] font-semibold tracking-[1px] mb-3 uppercase">Escolha uma cor</Text>
          <View className="flex-row flex-wrap gap-3">
            {COLORS.map(color => (
              <TouchableOpacity 
                key={color} onPress={() => setSelectedColor(color)}
                className={`w-10 h-10 rounded-full border-4 ${selectedColor === color ? "border-text-main" : "border-transparent"}`}
                style={{ backgroundColor: color }}
              />
            ))}
          </View>
        </View>

        <TouchableOpacity
          onPress={handleSave} disabled={isLoading} activeOpacity={0.8}
          className={`h-14 rounded-2xl items-center justify-center shadow-lg mb-8 ${isLoading ? "bg-primary/50" : "bg-primary"}`}
        >
          {isLoading ? <ActivityIndicator color="#FFFFFF" /> : <Text className="text-white text-[16px] font-bold tracking-[0.5px]">Criar Meta</Text>}
        </TouchableOpacity>
      </ScrollView>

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