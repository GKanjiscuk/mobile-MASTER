import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useThemeColors } from "../../hooks/use-theme-colors";

export interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: "INCOME" | "EXPENSE";
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
  date: string;
  originalCurrency?: string;
  originalAmount?: number;
  categoryId?: string; 
  categoryIsEssential?: boolean; 
  splitWithCount?: number; 
  isRecurring?: boolean; // <-- ADICIONADO AQUI
}

interface TransactionCardProps {
  item: Transaction;
  isBalanceVisible: boolean;
  onLongPress?: () => void;
  onPress?: () => void; 
}

export function TransactionCard({ item, isBalanceVisible, onLongPress, onPress }: TransactionCardProps) {
  const colors = useThemeColors();
  const isIncome = item.type === "INCOME";

  const formatCurrency = (value: number) => value.toFixed(2).replace(".", ",");
  const formattedDate = new Date(item.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });

  const iconColor = item.categoryColor || colors.textMuted;
  const iconName = item.categoryIcon || (isIncome ? "arrow-up-circle" : "arrow-down-circle");

  return (
    <TouchableOpacity
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={500}
      activeOpacity={0.7}
      className="flex-row items-center justify-between p-4 bg-surface rounded-2xl mb-3 shadow-sm border border-border"
    >
      <View className="flex-row items-center flex-1">
        <View
          className="w-12 h-12 rounded-full items-center justify-center mr-4 border"
          style={{ backgroundColor: `${iconColor}15`, borderColor: `${iconColor}30` }}
        >
          <Feather name={iconName as any} size={20} color={iconColor} />
        </View>

        <View className="flex-1 pr-2">
          <Text className="text-text-main text-[15px] font-bold" numberOfLines={1}>
            {item.description}
          </Text>
          <View className="flex-row items-center mt-1">
            <Text className="text-text-muted text-[12px] capitalize">
              {item.categoryName || (isIncome ? "Receita" : "Despesa")}
            </Text>
            <View className="w-1 h-1 rounded-full bg-text-muted mx-2" />
            <Text className="text-text-muted text-[12px]">{formattedDate}</Text>
            
            {/* TAG VISUAL DE ASSINATURA/FIXO */}
            {item.isRecurring && (
              <View className="flex-row items-center ml-2 bg-primary/10 px-1.5 py-0.5 rounded-md">
                <Feather name="refresh-cw" size={10} color={colors.primary} />
                <Text className="text-primary text-[9px] font-bold ml-1 uppercase">Fixo</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      <View className="items-end pl-2">
        <Text
          className={`text-[16px] font-bold ${
            isIncome ? "text-primary" : "text-danger"
          }`}
        >
          {isIncome ? "+ " : "- "}R$ {isBalanceVisible ? formatCurrency(item.amount) : "••••"}
        </Text>
      </View>
    </TouchableOpacity>
  );
}