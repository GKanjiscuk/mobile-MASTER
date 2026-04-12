import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';

export interface Transaction {
  id: string;
  type: "INCOME" | "EXPENSE";
  amount: number;
  description: string;
  date: string;
  originalCurrency?: string;
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
}

interface TransactionCardProps {
  item: Transaction;
  isBalanceVisible: boolean;
  onLongPress: () => void;
}

export function TransactionCard({ item, isBalanceVisible, onLongPress }: TransactionCardProps) {
  const isIncome = item.type === "INCOME";

  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = date.toLocaleString('pt-BR', { month: 'short' }).replace('.', '');
    return `${day} ${month.charAt(0).toUpperCase() + month.slice(1)}`;
  };

  const formatCurrency = (value: number) => {
    return value.toFixed(2).replace(".", ",");
  };

  return (
    <TouchableOpacity 
      activeOpacity={0.7} 
      onLongPress={onLongPress}
      delayLongPress={500}
      className="flex-row items-center bg-[#1C1C1E] p-4 rounded-2xl mb-3 border border-[#2C2C2E]/60"
    >
      <View className="w-12 h-12 rounded-full items-center justify-center bg-[#2C2C2E]/40 border border-[#2C2C2E]">
        <Feather name={(item.categoryIcon || "help-circle") as any} size={20} color={item.categoryColor || "#8E8E93"} />
      </View>
      <View className="flex-1 ml-4">
        <Text className="text-[#E5E5EA] text-[15px] font-bold" numberOfLines={1}>{item.description}</Text>
        <Text className="text-[#636366] text-[12px] mt-0.5">{item.categoryName || "Outros"} • {formatDate(item.date)}</Text>
      </View>
      <Text className={`text-[15px] font-bold ${isIncome ? "text-[#00D6BA]" : "text-[#FF453A]"}`}>
        {isIncome ? "+ " : "- "}
        {isBalanceVisible ? `R$ ${formatCurrency(Math.abs(item.amount))}` : "••••"}
      </Text>
    </TouchableOpacity>
  );
}