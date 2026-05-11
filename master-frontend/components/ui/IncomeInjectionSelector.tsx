import React from 'react';
import { View, Text, TouchableOpacity, TextInput, Alert } from 'react-native';
import { Feather } from "@expo/vector-icons";
import { useThemeColors } from "../../hooks/use-theme-colors";

interface IncomeInjectionSelectorProps {
  incomeType: "AUTO" | "MANUAL";
  onIncomeTypeChange: (type: "AUTO" | "MANUAL") => void;
  incomeDay: string;
  onIncomeDayChange: (day: string) => void;
  isEditable?: boolean;
}

export const IncomeInjectionSelector: React.FC<IncomeInjectionSelectorProps> = ({
  incomeType,
  onIncomeTypeChange,
  incomeDay,
  onIncomeDayChange,
  isEditable = true,
}) => {
  const colors = useThemeColors();

  // NOVA LÓGICA: Dá um feedback visual se o utilizador tentar clicar sem estar no modo edição
  const handlePress = (type: "AUTO" | "MANUAL") => {
    if (isEditable) {
      onIncomeTypeChange(type);
    } else {
      Alert.alert("Modo de Leitura", "Clique no botão 'Editar' acima para alterar as suas configurações de renda.");
    }
  };

  return (
    <View className="gap-3">
      <Text className="text-[14px] font-bold text-text-main mb-1">Como adicionar esta renda?</Text>
      
      {/* Opção Automática */}
      <TouchableOpacity 
        onPress={() => handlePress("AUTO")}
        activeOpacity={isEditable ? 0.7 : 1}
        className={`flex-row items-center p-4 rounded-[20px] border-2 ${
          incomeType === "AUTO" 
            ? "border-primary bg-primary/5" 
            : "border-border bg-background"
        } ${!isEditable && incomeType !== "AUTO" ? "opacity-40" : ""}`}
      >
        <View className={`h-10 w-10 items-center justify-center rounded-full ${incomeType === "AUTO" ? "bg-primary" : "bg-surface border border-border"}`}>
          <Feather name="calendar" size={18} color={incomeType === "AUTO" ? "#FFF" : colors.textMuted} />
        </View>
        <View className="ml-4 flex-1">
          <Text className={`font-bold text-[15px] ${incomeType === "AUTO" ? "text-primary" : "text-text-main"}`}>Automática</Text>
          <Text className="text-[11px] text-text-muted">Adiciona ao saldo todo mês</Text>
        </View>
        {incomeType === "AUTO" && <Feather name="check-circle" size={20} color={colors.primary} />}
      </TouchableOpacity>

      {/* Seletor de Dia (Aparece se for AUTO) */}
      {incomeType === "AUTO" && (
        <View className="flex-row items-center justify-between bg-background border border-border rounded-[16px] px-4 py-3 ml-4">
          <Text className="text-text-main text-[13px] font-medium">Dia do mês:</Text>
          <View className="flex-row items-center">
            <TextInput 
              className={`font-bold text-[16px] w-10 text-center ${isEditable ? "text-primary" : "text-text-muted"}`}
              value={incomeDay} 
              onChangeText={onIncomeDayChange} 
              keyboardType="numeric" 
              maxLength={2}
              editable={isEditable}
            />
            {isEditable && <Feather name="edit-3" size={12} color={colors.primary} />}
          </View>
        </View>
      )}

      {/* Opção Manual */}
      <TouchableOpacity 
        onPress={() => handlePress("MANUAL")}
        activeOpacity={isEditable ? 0.7 : 1}
        className={`flex-row items-center p-4 rounded-[20px] border-2 ${
          incomeType === "MANUAL" 
            ? "border-primary bg-primary/5" 
            : "border-border bg-background"
        } ${!isEditable && incomeType !== "MANUAL" ? "opacity-40" : ""}`}
      >
        <View className={`h-10 w-10 items-center justify-center rounded-full ${incomeType === "MANUAL" ? "bg-primary" : "bg-surface border border-border"}`}>
          <Feather name="edit-2" size={18} color={incomeType === "MANUAL" ? "#FFF" : colors.textMuted} />
        </View>
        <View className="ml-4 flex-1">
          <Text className={`font-bold text-[15px] ${incomeType === "MANUAL" ? "text-primary" : "text-text-main"}`}>Manual</Text>
          <Text className="text-[11px] text-text-muted">Eu registro quando receber</Text>
        </View>
        {incomeType === "MANUAL" && <Feather name="check-circle" size={20} color={colors.primary} />}
      </TouchableOpacity>
    </View>
  );
};