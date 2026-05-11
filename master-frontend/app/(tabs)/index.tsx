import { apiFetch } from "@/services/api";
import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  RefreshControl,
} from "react-native";
import { PieChart } from "react-native-gifted-charts";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CustomAlert } from "../../components/ui/CustomAlert";
import {
  Transaction,
  TransactionCard,
} from "../../components/ui/TransactionCard";
import { useThemeColors } from "../../hooks/use-theme-colors";

// ✅ COMPONENTE MOVIDO PARA FORA: Evita bugs de re-renderização e perda de referência do hook de cor
const QuickAction = ({ icon, label, onPress, iconColor }: any) => (
  <TouchableOpacity onPress={onPress} className="items-center w-[76px]">
    <View className="h-[60px] w-[60px] rounded-full bg-surface border border-border items-center justify-center mb-2 shadow-sm">
      <Feather name={icon} size={22} color={iconColor} />
    </View>
    <Text className="text-[12px] font-bold text-text-main text-center leading-tight" numberOfLines={2}>
      {label}
    </Text>
  </TouchableOpacity>
);

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();

  const [userName, setUserName] = useState("Carregando...");
  const [isBalanceVisible, setIsBalanceVisible] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [currentDate, setCurrentDate] = useState(new Date());
  const [transactionToDelete, setTransactionToDelete] =
    useState<Transaction | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [isThemeTransitioning, setIsThemeTransitioning] = useState(false);

  useEffect(() => {
    setIsThemeTransitioning(true);
    const timeout = setTimeout(() => {
      setIsThemeTransitioning(false);
    }, 150);
    return () => clearTimeout(timeout);
  }, [colors.background]);

  useFocusEffect(
    useCallback(() => {
      fetchTransactions();
      loadUserName();
    }, []),
  );

  const loadUserName = async () => {
    try {
      const name = await SecureStore.getItemAsync("master_user_name");
      setUserName(name ? name.split(" ")[0] : "Usuário");
    } catch {
      setUserName("Usuário");
    }
  };

  const fetchTransactions = async (isRefreshing = false) => {
    try {
      if (!isRefreshing) setIsLoading(true);
      const response = await apiFetch("/transactions", { method: "GET" });
      if (!response.ok) throw new Error("Falha");
      const data = await response.json();
      setTransactions(data);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
      setRefreshing(false); 
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchTransactions(true);
    loadUserName();
  }, []);

  const executeDeleteTransaction = async () => {
    if (!transactionToDelete) return;
    try {
      setIsDeleting(true);
      await apiFetch(`/transactions/${transactionToDelete.id}`, {
        method: "DELETE",
      });
      await fetchTransactions();
    } catch (error) {
      console.error(error);
    } finally {
      setIsDeleting(false);
      setTransactionToDelete(null);
    }
  };

  const handleLockScreen = async () => {
    try {
      await SecureStore.deleteItemAsync("master_jwt_token");
      router.replace("/login");
    } catch (error) {
      console.error("Erro ao bloquear a tela:", error);
    }
  };

  const changeMonth = (direction: "prev" | "next") => {
    setCurrentDate((prev) => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() + (direction === "next" ? 1 : -1));
      return newDate;
    });
  };

  const dashboardData = useMemo(() => {
    let saldoGeral = 0;
    let totalIncomeMonth = 0;
    let totalExpenseMonth = 0;
    const expensesByCategory: Record<
      string,
      { name: string; color: string; total: number }
    > = {};

    transactions.forEach((tx) => {
      const txDate = new Date(tx.date);
      
      if (tx.type === "INCOME") saldoGeral += tx.amount;
      else saldoGeral -= tx.amount;

      const isCurrentMonth =
        txDate.getMonth() === currentDate.getMonth() &&
        txDate.getFullYear() === currentDate.getFullYear();

      if (isCurrentMonth) {
        if (tx.type === "INCOME") {
          totalIncomeMonth += tx.amount;
        } else if (tx.type === "EXPENSE") {
          totalExpenseMonth += tx.amount;
          const catId = tx.categoryId || "sem-categoria";
          if (!expensesByCategory[catId]) {
            expensesByCategory[catId] = {
              name: tx.categoryName || "Desconhecida",
              color: tx.categoryColor || "#8E8E93",
              total: 0,
            };
          }
          expensesByCategory[catId].total += tx.amount;
        }
      }
    });

    const balancoDoMes = totalIncomeMonth - totalExpenseMonth;
    const chartData = Object.values(expensesByCategory)
      .sort((a, b) => b.total - a.total)
      .map((cat) => ({
        value: cat.total,
        color: cat.color,
        label: cat.name,
        percent:
          totalExpenseMonth > 0
            ? `${Math.round((cat.total / totalExpenseMonth) * 100)}%`
            : "0%",
      }));

    return {
      saldoGeral,
      totalIncomeMonth,
      totalExpenseMonth,
      balancoDoMes,
      chartData,
    };
  }, [transactions, currentDate]);

  const formatCurrency = (value: number) => value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const monthName = currentDate.toLocaleString("pt-BR", {
    month: "long",
    year: "numeric",
  });

  const isMonthPositive = dashboardData.balancoDoMes >= 0;
  const balancoMesAbsoluto = Math.abs(dashboardData.balancoDoMes);

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView
        contentContainerClassName="px-6 pb-40"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh} 
            tintColor={colors.primary} 
            colors={[colors.primary]} 
          />
        }
      >
        <View className="mb-6 flex-row items-center justify-between pt-5">
          <View>
            <Text className="mb-0.5 text-[13px] font-medium text-text-muted">
              Bem-vindo,
            </Text>
            <Text className="text-[20px] font-bold tracking-tight text-text-main">
              {userName}
            </Text>
          </View>
          <View className="flex-row gap-3">
            <TouchableOpacity
              onPress={handleLockScreen}
              className="h-10 w-10 items-center justify-center rounded-full border border-border bg-surface shadow-sm"
            >
              <Feather name="lock" size={18} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity className="h-10 w-10 items-center justify-center rounded-full border border-border bg-surface shadow-sm">
              <Feather name="bell" size={18} color={colors.textMain} />
            </TouchableOpacity>
          </View>
        </View>

        {isLoading && !refreshing ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : (
          <>
            <View className="mb-6">
              <Text className="mb-2 text-[12px] font-bold uppercase tracking-[1.5px] text-text-muted">
                Balanço geral
              </Text>
              <View className="flex-row items-start justify-between">
                <View className="flex-1 justify-center">
                  {isBalanceVisible ? (
                    <Text
                      className={`text-[28.5px] font-bold tracking-tight ${dashboardData.saldoGeral < 0 ? "text-danger" : "text-text-main"}`}
                      style={{ fontVariant: ["tabular-nums"] }}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      <Text className="mr-1 text-[28px] font-medium text-text-muted">R$ </Text>
                      {formatCurrency(dashboardData.saldoGeral)}
                    </Text>
                  ) : (
                    <Text className="mt-1 text-[30px] font-bold tracking-tight text-text-main">••••••••</Text>
                  )}

                  <View className={`mt-2 flex-row items-center self-start rounded-full px-2.5 py-1 ${isMonthPositive ? 'bg-primary/10' : 'bg-danger/10'}`}>
                    <Feather name={isMonthPositive ? "trending-up" : "trending-down"} size={12} color={isMonthPositive ? colors.primary : colors.danger} />
                    <Text className={`ml-1.5 text-[12px] font-bold ${isMonthPositive ? 'text-primary' : 'text-danger'}`}>
                      Mês atual: {isBalanceVisible ? `${isMonthPositive ? '+' : '-'} R$ ${formatCurrency(balancoMesAbsoluto)}` : "••••"}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  className="ml-4 mt-1 h-12 w-12 items-center justify-center rounded-full border border-border bg-surface shadow-sm"
                  onPress={() => setIsBalanceVisible(!isBalanceVisible)}
                  hitSlop={15}
                >
                  <Feather name={isBalanceVisible ? "eye" : "eye-off"} size={20} color={colors.primary} />
                </TouchableOpacity>
              </View>
            </View>

            {/* AÇÕES RÁPIDAS (ESTILO NUBANK) */}
            <View className="mb-8 -mx-6">
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false} 
                contentContainerStyle={{ paddingHorizontal: 24, gap: 8 }}
              >
                <QuickAction icon="plus" label="Nova Transação" onPress={() => router.push('/new-transaction')} iconColor={colors.textMain} />
                {/* ✅ O NOVO BOTÃO VIAGENS AQUI */}
                <QuickAction icon="map" label="Viagens" onPress={() => router.push('/travels')} iconColor={colors.textMain} />
                <QuickAction icon="trending-up" label="Simulador" onPress={() => router.push('/simulation')} iconColor={colors.textMain} />
                <QuickAction icon="target" label="Minhas Metas" onPress={() => router.push('/goals')} iconColor={colors.textMain} />
                <QuickAction icon="pie-chart" label="Categorias" onPress={() => router.push('/new-category')} iconColor={colors.textMain} />
              </ScrollView>
            </View>

            <View className="mb-6 flex-row items-center justify-between rounded-full border border-border bg-surface px-4 py-2 shadow-sm">
              <TouchableOpacity onPress={() => changeMonth("prev")} className="p-2">
                <Feather name="chevron-left" size={20} color={colors.primary} />
              </TouchableOpacity>
              <Text className="font-bold capitalize text-text-main">{monthName}</Text>
              <TouchableOpacity onPress={() => changeMonth("next")} className="p-2">
                <Feather name="chevron-right" size={20} color={colors.primary} />
              </TouchableOpacity>
            </View>

            <View className="mb-8 flex-row justify-between">
              <View className="mr-2 flex-1 rounded-2xl border border-border bg-surface p-4 shadow-sm">
                <View className="mb-3 flex-row items-center">
                  <View className="bg-primary/10 h-8 w-8 items-center justify-center rounded-full">
                    <Feather name="arrow-up-right" color={colors.primary} size={16} />
                  </View>
                  <Text className="ml-2 text-[11px] font-bold uppercase tracking-wider text-text-muted">Entradas</Text>
                </View>
                <Text className="text-[18px] font-bold text-text-main">
                  {isBalanceVisible ? `R$ ${formatCurrency(dashboardData.totalIncomeMonth)}` : "••••"}
                </Text>
              </View>

              <View className="ml-2 flex-1 rounded-2xl border border-border bg-surface p-4 shadow-sm">
                <View className="mb-3 flex-row items-center">
                  <View className="bg-danger/10 h-8 w-8 items-center justify-center rounded-full">
                    <Feather name="arrow-down-right" color={colors.danger} size={16} />
                  </View>
                  <Text className="ml-2 text-[11px] font-bold uppercase tracking-wider text-text-muted">Saídas</Text>
                </View>
                <Text className="text-[18px] font-bold text-text-main">
                  {isBalanceVisible ? `R$ ${formatCurrency(dashboardData.totalExpenseMonth)}` : "••••"}
                </Text>
              </View>
            </View>

            <View className="mb-8 rounded-[24px] border border-border bg-surface p-6 shadow-sm">
              <View className="mb-5 flex-row items-end justify-between">
                <Text className="text-[16px] font-bold text-text-main">Gastos de {monthName.split(" ")[0]}</Text>
              </View>
              {dashboardData.chartData.length > 0 ? (
                <View className="flex-row items-center justify-between">
                  <View className="items-center justify-center">
                    {isThemeTransitioning ? (
                      <View style={{ width: 130, height: 130, alignItems: "center", justifyContent: "center" }}>
                        <ActivityIndicator color={colors.primary} />
                      </View>
                    ) : (
                      <PieChart
                        data={dashboardData.chartData}
                        donut
                        innerRadius={45}
                        radius={65}
                        innerCircleColor="transparent"
                        centerLabelComponent={() => (
                          <View className="items-center justify-center">
                            <Text className="text-[10px] font-bold tracking-wider text-text-main">TOTAL</Text>
                            <Text className="mt-0.5 text-[14px] font-bold text-text-main">
                              {isBalanceVisible ? `R$ ${formatCurrency(dashboardData.totalExpenseMonth)}` : "••••"}
                            </Text>
                          </View>
                        )}
                      />
                    )}
                  </View>
                  <View className="ml-6 flex-1 justify-center">
                    {dashboardData.chartData.slice(0, 4).map((item, index) => (
                      <View key={index} className="flex-row items-center justify-between py-1.5">
                        <View className="flex-row items-center">
                          <View className="mr-3 h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} />
                          <Text className="text-[13px] font-medium text-text-main" numberOfLines={1} style={{ maxWidth: 80 }}>
                            {item.label}
                          </Text>
                        </View>
                        <Text className="text-[13px] font-bold text-text-muted">{item.percent}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : (
                <View className="items-center justify-center py-4">
                  <Text className="text-[13px] font-medium text-text-muted">Sem despesas neste mês.</Text>
                </View>
              )}
            </View>

            <View>
              <View className="mb-4 flex-row items-center justify-between">
                <Text className="text-[18px] font-bold text-text-main">Últimas Transações</Text>
                {transactions.length > 5 && (
                  <TouchableOpacity onPress={() => router.push("/all-transactions")} className="bg-border/50 rounded-full px-3 py-1.5">
                    <Text className="text-[12px] font-bold text-primary">Ver todas</Text>
                  </TouchableOpacity>
                )}
              </View>
              <View>
                {transactions.length === 0 ? (
                  <Text className="py-4 text-center font-semibold text-text-muted">O seu histórico está vazio.</Text>
                ) : (
                  transactions
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .slice(0, 5)
                    .map((transaction) => (
                      <TransactionCard key={transaction.id} item={transaction} isBalanceVisible={isBalanceVisible} onLongPress={() => setTransactionToDelete(transaction)} />
                    ))
                )}
              </View>
            </View>
          </>
        )}
      </ScrollView>

      <CustomAlert
        visible={!!transactionToDelete}
        title="Excluir Transação"
        message={`Deseja apagar "${transactionToDelete?.description}"?`}
        type="confirm"
        confirmText={isDeleting ? "Apagando..." : "Excluir"}
        onClose={() => setTransactionToDelete(null)}
        onConfirm={executeDeleteTransaction}
      />
    </View>
  );
}