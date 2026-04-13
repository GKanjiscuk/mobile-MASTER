import React, { useState, useCallback, useMemo } from "react";
import { View, Text, ScrollView, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { Feather } from "@expo/vector-icons";
import * as SecureStore from "expo-secure-store";
import { apiFetch } from "@/services/api";
import { Transaction } from "../../components/ui/TransactionCard";

export default function BudgetsScreen() {
  const insets = useSafeAreaInsets();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [userIncome, setUserIncome] = useState<number>(0);

  useFocusEffect(
    useCallback(() => {
      loadUserData();
      fetchData();
    }, [])
  );

  const loadUserData = async () => {
    const income = await SecureStore.getItemAsync("master_user_income");
    if (income) setUserIncome(parseFloat(income));
  };

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [txRes, catRes] = await Promise.all([
        apiFetch("/transactions", { method: "GET" }),
        apiFetch("/categories", { method: "GET" })
      ]);
      
      if (txRes.ok) setTransactions(await txRes.json());
      if (catRes.ok) setCategories(await catRes.json());
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const budgetData = useMemo(() => {
    let gastosEssenciais = 0;
    let gastosLivres = 0;
    let totalInvestido = 0;

    const currentDate = new Date();

    transactions.forEach(tx => {
      const txDate = new Date(tx.date);
      const isCurrentMonth = txDate.getMonth() === currentDate.getMonth() && txDate.getFullYear() === currentDate.getFullYear();

      if (isCurrentMonth && tx.type === "EXPENSE") {
          if (tx.categoryName && tx.categoryName.toLowerCase().includes("investimento")) {
            totalInvestido += tx.amount;
          } else if (tx.categoryIsEssential) {
            gastosEssenciais += tx.amount;
          } else {
            gastosLivres += tx.amount;
          }
      }
    });

    return {
      essenciais: { spent: gastosEssenciais, limit: userIncome * 0.50 },
      livres: { spent: gastosLivres, limit: userIncome * 0.30 },
      investimentos: { spent: totalInvestido, limit: userIncome * 0.20 }
    };
  }, [transactions, userIncome]);

  
  const individualBudgets = useMemo(() => {
    const categorySpent: Record<string, number> = {};
    const currentDate = new Date();
    
    transactions.forEach(tx => {
      const txDate = new Date(tx.date);
      if (tx.type === "EXPENSE" && txDate.getMonth() === currentDate.getMonth() && txDate.getFullYear() === currentDate.getFullYear()) {
         if (tx.categoryId) {
            categorySpent[tx.categoryId] = (categorySpent[tx.categoryId] || 0) + tx.amount;
         }
      }
    });

    return categories
      .filter(cat => cat.budgetLimit && cat.budgetLimit > 0)
      .map(cat => ({
         id: cat.id,
         title: cat.name.replace(" (Investimento)", ""), 
         spent: categorySpent[cat.id] || 0,
         limit: cat.budgetLimit,
         color: cat.color,
         iconName: cat.icon
      }));
  }, [transactions, categories]);

  const formatCurrency = (value: number) => value.toFixed(2).replace(".", ",");

  const ProgressBar = ({ title, description, spent, limit, color, iconName }: { title: string, description: string, spent: number, limit: number, color: string, iconName: any }) => {
    const percentage = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;
    const isOverBudget = limit > 0 && spent > limit;
    const barColor = isOverBudget ? "#FF453A" : color;

    return (
      <View 
        className="bg-[#1C1C1E] p-6 rounded-[24px] border mb-6" 
        style={{ borderColor: isOverBudget ? '#FF453A50' : '#2C2C2E' }}
      >
        <View className="flex-row items-center justify-between mb-5">
          <View className="flex-row items-center flex-1">
            <View className="w-12 h-12 rounded-2xl items-center justify-center mr-4" style={{ backgroundColor: `${barColor}15` }}>
              <Feather name={iconName} size={22} color={barColor} />
            </View>
            <View className="flex-1 pr-2">
              <Text className="text-[#E5E5EA] text-[18px] font-bold" numberOfLines={1}>{title}</Text>
              <Text className="text-[#636366] text-[12px] mt-0.5" numberOfLines={1}>{description}</Text>
            </View>
          </View>
        </View>

        <View className="flex-row justify-between items-baseline mb-3">
            <Text 
                className={`text-[24px] font-bold ${isOverBudget ? "text-[#FF453A]" : "text-[#E5E5EA]"}`}
                style={{ fontVariant: ['tabular-nums'] }}
            >
              R$ {formatCurrency(spent)}
            </Text>
            <Text className="text-[#636366] text-[13px] font-medium">
              limite R$ {formatCurrency(limit)}
            </Text>
        </View>

        <View className="h-2 w-full bg-[#2C2C2E] rounded-full overflow-hidden">
          <View 
            className="h-full rounded-full" 
            style={{ width: `${percentage}%`, backgroundColor: barColor }} 
          />
        </View>

        {isOverBudget && (
          <View className="flex-row items-center mt-4 bg-[#FF453A]/10 p-3 rounded-xl border border-[#FF453A]/20">
            <Feather name="alert-circle" size={14} color="#FF453A" />
            <Text className="text-[#FF453A] text-[11px] font-bold ml-2">
              Limite ultrapassado para este mês.
            </Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#0D0D0D", paddingTop: insets.top }}>
      
      <View className="px-6 pt-10 pb-6">
        <Text className="text-[#E5E5EA] text-[28px] font-bold tracking-tight">Orçamentos</Text>
        <Text className="text-[#636366] text-[13px] mt-1 font-medium">Controle pela regra 50/30/20</Text>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#00D6BA" />
        </View>
      ) : (
        <ScrollView contentContainerClassName="px-6 pb-40" showsVerticalScrollIndicator={false}>
          
          {userIncome === 0 && (
            <View className="bg-[#FF9F0A]/10 border border-[#FF9F0A]/20 p-4 rounded-2xl mb-6">
               <Text className="text-[#FF9F0A] text-[12px] font-bold text-center">
                 Defina sua renda no perfil para ativar os cálculos automáticos.
               </Text>
            </View>
          )}

          <ProgressBar 
            title="Necessidades" 
            description="Contas fixas e essenciais"
            spent={budgetData.essenciais.spent} 
            limit={budgetData.essenciais.limit} 
            color="#00D6BA" 
            iconName="shield"
          />

          <ProgressBar 
            title="Desejos Pessoais" 
            description="Lazer e estilo de vida"
            spent={budgetData.livres.spent} 
            limit={budgetData.livres.limit} 
            color="#BF5AF2" 
            iconName="star"
          />

          <ProgressBar 
            title="Investimentos" 
            description="Futuro e reservas"
            spent={budgetData.investimentos.spent} 
            limit={budgetData.investimentos.limit} 
            color="#0A84FF" 
            iconName="trending-up"
          />

          
          {individualBudgets.length > 0 && (
            <View className="mt-8 border-t border-[#2C2C2E] pt-8">
              <Text className="text-[#E5E5EA] text-[20px] font-bold tracking-tight mb-6">Limites por Categoria</Text>
              {individualBudgets.map(budget => (
                <ProgressBar 
                  key={budget.id} 
                  title={budget.title} 
                  description="Limite personalizado" 
                  spent={budget.spent} 
                  limit={budget.limit} 
                  color={budget.color} 
                  iconName={budget.iconName} 
                />
              ))}
            </View>
          )}

        </ScrollView>
      )}
    </View>
  );
}