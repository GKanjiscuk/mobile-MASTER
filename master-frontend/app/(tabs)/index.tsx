import React, { useState, useCallback, useMemo } from "react";
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { PieChart } from "react-native-gifted-charts";
import { useFocusEffect, router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { apiFetch } from "@/services/api";

import { TransactionCard, Transaction } from "../../components/ui/TransactionCard";
import { CustomAlert } from "../../components/ui/CustomAlert";

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  
  const [userName, setUserName] = useState("Carregando...");
  const [isBalanceVisible, setIsBalanceVisible] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);


  const [currentDate, setCurrentDate] = useState(new Date());

  const [transactionToDelete, setTransactionToDelete] = useState<Transaction | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      fetchTransactions();
      loadUserName();
    }, [])
  );

  const loadUserName = async () => {
    try {
      const name = await SecureStore.getItemAsync("master_user_name");
      setUserName(name ? name.split(" ")[0] : "Usuário");
    } catch {
      setUserName("Usuário");
    }
  };

  const fetchTransactions = async () => {
    try {
      setIsLoading(true);
      const response = await apiFetch("/transactions", { method: "GET" });
      if (!response.ok) throw new Error("Falha");
      const data = await response.json();
      setTransactions(data);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const executeDeleteTransaction = async () => {
    if (!transactionToDelete) return;
    try {
      setIsDeleting(true);
      await apiFetch(`/transactions/${transactionToDelete.id}`, { method: "DELETE" });
      await fetchTransactions();
    } catch (error) {
      console.error(error);
    } finally {
      setIsDeleting(false);
      setTransactionToDelete(null);
    }
  };

  const changeMonth = (direction: "prev" | "next") => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() + (direction === "next" ? 1 : -1));
      return newDate;
    });
  };

  const dashboardData = useMemo(() => {
    let saldoGeral = 0;
    let totalIncomeMonth = 0;
    let totalExpenseMonth = 0;
    const expensesByCategory: Record<string, { name: string, color: string, total: number }> = {};

    transactions.forEach(tx => {
      const txDate = new Date(tx.date);
      const isCurrentMonth = txDate.getMonth() === currentDate.getMonth() && txDate.getFullYear() === currentDate.getFullYear();
    
      if (tx.type === "INCOME") saldoGeral += tx.amount;
      else saldoGeral -= tx.amount;
    
      if (isCurrentMonth) {
        if (tx.type === "INCOME") {
          totalIncomeMonth += tx.amount;
        } else if (tx.type === "EXPENSE") {
          totalExpenseMonth += tx.amount;
          
          const catId = tx.categoryId || "sem-categoria";
          if (!expensesByCategory[catId]) {
            expensesByCategory[catId] = { name: tx.categoryName || "Desconhecida", color: tx.categoryColor || "#8E8E93", total: 0 };
          }
          expensesByCategory[catId].total += tx.amount;
        }
      }
    });

    const balancoDoMes = totalIncomeMonth - totalExpenseMonth;

    const chartData = Object.values(expensesByCategory)
      .sort((a, b) => b.total - a.total)
      .map(cat => ({
        value: cat.total,
        color: cat.color,
        label: cat.name,
        percent: totalExpenseMonth > 0 ? `${Math.round((cat.total / totalExpenseMonth) * 100)}%` : "0%"
      }));

    return { saldoGeral, totalIncomeMonth, totalExpenseMonth, balancoDoMes, chartData };
  }, [transactions, currentDate]);

  const formatCurrency = (value: number) => value.toFixed(2).replace(".", ",");
  const monthName = currentDate.toLocaleString('pt-BR', { month: 'long', year: 'numeric' });

  return (
    <View style={{ flex: 1, backgroundColor: "#0D0D0D", paddingTop: insets.top }}>
      <ScrollView contentContainerClassName="px-6 pb-40" showsVerticalScrollIndicator={false}>
        
        
          <View className="flex-row justify-between items-center pt-5 mb-6">
            <View>
              <Text className="text-[#636366] text-[13px] font-medium mb-0.5">Bem-vindo,</Text>
              <Text className="text-[#E5E5EA] text-[20px] font-bold tracking-tight">{userName}</Text>
            </View>
            <TouchableOpacity className="w-10 h-10 bg-[#1C1C1E] border border-[#2C2C2E] rounded-full items-center justify-center">
              <Feather name="bell" size={18} color="#E5E5EA" />
            </TouchableOpacity>
          </View>

        {isLoading ? (
          <ActivityIndicator size="large" color="#00D6BA" style={{ marginTop: 40 }} />
        ) : (
          <>
            <View className="mb-8">
          <Text className="text-[#636366] text-[12px] font-bold tracking-[1.5px] mb-2 uppercase">Saldo Geral</Text>
          
          <View className="flex-row items-center justify-between">
            
            <View className="flex-1 justify-center">
              {isBalanceVisible ? (
                <Text 
                  className={`text-[28.5px] font-bold tracking-tight ${dashboardData.saldoGeral < 0 ? "text-[#FF453A]" : "text-[#E5E5EA]"}`}
                  style={{ fontVariant: ['tabular-nums'] }}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  <Text className="text-[28px] text-[#636366] font-medium mr-1">R$ </Text>
                  {formatCurrency(dashboardData.saldoGeral)}
                </Text>
              ) : (
                <Text className="text-[#E5E5EA] text-[30px] font-bold tracking-tight mt-1">
                  ••••••••
                </Text>
              )}
            </View>

            
            <TouchableOpacity 
              className="w-12 h-12 ml-4 bg-[#1C1C1E] border border-[#2C2C2E] rounded-full items-center justify-center" 
              onPress={() => setIsBalanceVisible(!isBalanceVisible)} 
              hitSlop={15}
            >
              <Feather name={isBalanceVisible ? "eye" : "eye-off"} size={20} color="#00D6BA" />
            </TouchableOpacity>
          </View>
        </View>

        
        <View className="flex-row items-center justify-between bg-[#1C1C1E] rounded-full px-4 py-2 mb-6 border border-[#2C2C2E]">
          <TouchableOpacity onPress={() => changeMonth("prev")} className="p-2">
            <Feather name="chevron-left" size={20} color="#00D6BA" />
          </TouchableOpacity>
          <Text className="text-[#E5E5EA] font-bold capitalize">{monthName}</Text>
          <TouchableOpacity onPress={() => changeMonth("next")} className="p-2">
            <Feather name="chevron-right" size={20} color="#00D6BA" />
          </TouchableOpacity>
        </View>

        <View className="flex-row justify-between mb-8">
              <View className="flex-1 bg-[#00D6BA]/10 p-4 rounded-2xl border border-[#00D6BA]/20 mr-2">
                <View className="flex-row items-center mb-2">
                  <Feather name="arrow-up-circle" color="#00D6BA" size={16} />
                  <Text className="text-[#00D6BA] text-[12px] font-bold ml-1.5">Entradas</Text>
                </View>
                <Text className="text-[#00D6BA] text-[18px] font-bold">
                  {isBalanceVisible ? `R$ ${formatCurrency(dashboardData.totalIncomeMonth)}` : "••••"}
                </Text>
              </View>
              
              <View className="flex-1 bg-[#FF453A]/10 p-4 rounded-2xl border border-[#FF453A]/20 ml-2">
                <View className="flex-row items-center mb-2">
                  <Feather name="arrow-down-circle" color="#FF453A" size={16} />
                  <Text className="text-[#FF453A] text-[12px] font-bold ml-1.5">Saídas</Text>
                </View>
                <Text className="text-[#FF453A] text-[18px] font-bold">
                  {isBalanceVisible ? `R$ ${formatCurrency(dashboardData.totalExpenseMonth)}` : "••••"}
                </Text>
              </View>
            </View>
            
            <View className="bg-[#1C1C1E] border border-[#2C2C2E]/60 rounded-[24px] p-6 mb-8">
              <View className="flex-row justify-between items-end mb-5">
                <Text className="text-[#E5E5EA] text-[16px] font-bold">Gastos de {monthName.split(" ")[0]}</Text>
              </View>
              {dashboardData.chartData.length > 0 ? (
                <View className="flex-row items-center justify-between">
                  <View className="items-center justify-center">
                    <PieChart
                      data={dashboardData.chartData} donut innerRadius={45} radius={65} innerCircleColor="#1C1C1E"
                      centerLabelComponent={() => (
                        <View className="items-center justify-center">
                          <Text className="text-[#636366] text-[10px] font-bold tracking-wider">TOTAL</Text>
                          <Text className="text-[#E5E5EA] text-[14px] font-bold mt-0.5">
                            {isBalanceVisible ? `R$ ${formatCurrency(dashboardData.totalExpenseMonth)}` : "••••"}
                          </Text>
                        </View>
                      )}
                    />
                  </View>
                  <View className="flex-1 ml-6 justify-center">
                    {dashboardData.chartData.slice(0, 4).map((item, index) => (
                      <View key={index} className="flex-row items-center justify-between py-1.5">
                        <View className="flex-row items-center">
                          <View className="w-3 h-3 rounded-full mr-3" style={{ backgroundColor: item.color }} />
                          <Text className="text-[#E5E5EA] text-[13px] font-medium" numberOfLines={1} style={{ maxWidth: 80 }}>{item.label}</Text>
                        </View>
                        <Text className="text-[#636366] text-[13px] font-bold">{item.percent}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : (
                <View className="items-center justify-center py-4">
                  <Text className="text-[#636366] text-[13px] font-medium">Sem despesas neste mês.</Text>
                </View>
              )}
            </View>

            <View>
              <View className="flex-row justify-between items-center mb-4">
                <Text className="text-[#E5E5EA] text-[18px] font-bold">Últimas Transações</Text>
                {transactions.length > 4 && (
                  <TouchableOpacity 
                    onPress={() => router.push('/all-transactions')} 
                    className="bg-[#2C2C2E]/50 px-3 py-1.5 rounded-full"
                  >
                    <Text className="text-[#00D6BA] text-[12px] font-bold">Ver todas</Text>
                  </TouchableOpacity>
                )}
              </View>

              <View>
                {transactions.length === 0 ? (
                  <Text className="text-[#636366] text-center py-4 font-semibold">O seu histórico está vazio.</Text>
                ) : (
                  transactions
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .slice(0, 4)
                    .map((transaction) => (
                      <TransactionCard 
                        key={transaction.id} 
                        item={transaction} 
                        isBalanceVisible={isBalanceVisible}
                        onLongPress={() => setTransactionToDelete(transaction)}
                      />
                  ))
                )}
              </View>
            </View>
          </>
        )}
      </ScrollView>

      <CustomAlert 
        visible={!!transactionToDelete} title="Excluir Transação"
        message={`Deseja apagar "${transactionToDelete?.description}"?`} type="confirm" confirmText={isDeleting ? "Apagando..." : "Excluir"}
        onClose={() => setTransactionToDelete(null)} onConfirm={executeDeleteTransaction}
      />
    </View>
  );
}