import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";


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
}


interface Props {
  item: Transaction; 
  isBalanceVisible?: boolean; 
  onLongPress?: () => void; 
}

export function TransactionCard({ item, isBalanceVisible = true, onLongPress }: Props) {
  const isIncome = item.type === "INCOME";

  const formatCurrency = (value: number) => {
    return value.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "");
  };

  return (
    <TouchableOpacity 
      onLongPress={onLongPress}
      delayLongPress={500} 
      activeOpacity={0.7}
      className="mb-3 flex-row items-center justify-between rounded-2xl border border-[#2C2C2E] bg-[#1C1C1E] p-4"
    >
      
      <View className="flex-row items-center flex-1">
        <View
          className="h-12 w-12 items-center justify-center rounded-full"
          style={{ backgroundColor: `${item.categoryColor || '#8E8E93'}15` }}
        >
          <Feather name={(item.categoryIcon || 'help-circle') as any} size={20} color={item.categoryColor || '#8E8E93'} />
        </View>

        <View className="ml-4 flex-1">
          <Text className="text-[16px] font-bold text-[#E5E5EA]" numberOfLines={1}>
            {item.description}
          </Text>
          <Text className="mt-0.5 text-[12px] text-[#636366]">
            {item.categoryName || 'Sem Categoria'} • {formatDate(item.date)}
          </Text>
        </View>
      </View>

      
      <View className="items-end pl-2">
        <Text
          className={`text-[16px] font-bold ${
            isIncome ? "text-[#00D6BA]" : "text-[#FF453A]"
          }`}
        >
          {isIncome ? "+ " : "- "}R$ {isBalanceVisible ? formatCurrency(item.amount) : "••••"}
        </Text>

        
        {item.originalCurrency && item.originalCurrency !== "BRL" && item.originalAmount && (
          <Text className="mt-1 text-[11px] font-medium text-[#636366]">  
            {item.originalCurrency} {isBalanceVisible ? formatCurrency(item.originalAmount) : "••••"}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
}