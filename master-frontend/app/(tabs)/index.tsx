import { apiFetch } from "@/services/api";
import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useCallback, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Modal,
    RefreshControl,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { PieChart } from "react-native-gifted-charts";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CustomAlert } from "../../components/ui/CustomAlert";
import { Transaction, TransactionCard } from "../../components/ui/TransactionCard";
import { useThemeColors } from "../../hooks/use-theme-colors";
import { getStyles } from "../../styles/home.styles";

// COMPONENTE MOVIDO PARA FORA: Evita bugs de re-renderização e perda de referência do hook de cor
const QuickAction = ({ icon, label, onPress, iconColor, styles }: any) => (
  <TouchableOpacity onPress={onPress} style={styles.quickActionItem}>
    <View style={styles.quickActionCircle}>
      <Feather name={icon} size={22} color={iconColor} />
    </View>
    <Text style={styles.quickActionLabel} numberOfLines={2}>
      {label}
    </Text>
  </TouchableOpacity>
);

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  
  // ✅ GERA OS ESTILOS DINAMICAMENTE
  const styles = useMemo(() => getStyles(colors), [colors]);

  const [userName, setUserName] = useState("Carregando...");
  const [isBalanceVisible, setIsBalanceVisible] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [currentDate, setCurrentDate] = useState(new Date());
  const [transactionToDelete, setTransactionToDelete] = useState<Transaction | null>(null);
  
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  
  const [isDeleting, setIsDeleting] = useState(false);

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
      
      if (selectedTransaction?.id === transactionToDelete.id) {
        setSelectedTransaction(null);
      }
      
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
  const monthName = currentDate.toLocaleString("pt-BR", { month: "long", year: "numeric" });

  const formatDetailedDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("pt-BR", {
      day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit",
    });
  };

  const isMonthPositive = dashboardData.balancoDoMes >= 0;
  const balancoMesAbsoluto = Math.abs(dashboardData.balancoDoMes);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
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
        {/* CABEÇALHO */}
        <View style={styles.header}>
          <View>
            <Text style={styles.welcomeText}>Bem-vindo,</Text>
            <Text style={styles.userNameText}>{userName}</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={handleLockScreen} style={styles.iconButton}>
              <Feather name="lock" size={18} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/notifications' as any)} style={styles.iconButton}>
              <Feather name="bell" size={18} color={colors.textMain} />
            </TouchableOpacity>
          </View>
        </View>

        {isLoading && !refreshing ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : (
          <>
            {/* BALANÇO GERAL */}
            <View style={styles.balanceSection}>
              <Text style={styles.sectionLabel}>Balanço geral</Text>
              <View style={styles.balanceRow}>
                <View style={styles.balanceColumn}>
                  {isBalanceVisible ? (
                    <Text 
                      style={[styles.balanceTotalText, { color: dashboardData.saldoGeral < 0 ? colors.danger : colors.textMain }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      <Text style={styles.currencySymbol}>R$ </Text>
                      {formatCurrency(dashboardData.saldoGeral)}
                    </Text>
                  ) : (
                    <Text style={styles.hiddenBalanceText}>••••••••</Text>
                  )}

                  <View style={[styles.monthBadge, { backgroundColor: isMonthPositive ? colors.primary + '1A' : colors.danger + '1A' }]}>
                    <Feather name={isMonthPositive ? "trending-up" : "trending-down"} size={12} color={isMonthPositive ? colors.primary : colors.danger} />
                    <Text style={[styles.monthBadgeText, { color: isMonthPositive ? colors.primary : colors.danger }]}>
                      Mês atual: {isBalanceVisible ? `${isMonthPositive ? '+' : '-'} R$ ${formatCurrency(balancoMesAbsoluto)}` : "••••"}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() => setIsBalanceVisible(!isBalanceVisible)}
                  hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                >
                  <Feather name={isBalanceVisible ? "eye" : "eye-off"} size={20} color={colors.primary} />
                </TouchableOpacity>
              </View>
            </View>

            {/* AÇÕES RÁPIDAS */}
            <View style={styles.quickActionsSection}>
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false} 
                contentContainerStyle={styles.quickActionsScrollContent}
              >
                {/* ✅ REQUISITO 28: BOTÃO DE CARTÕES ADICIONADO AQUI NO LUGAR DA NOVA TRANSAÇÃO */}
                <QuickAction styles={styles} icon="credit-card" label="Cartões" onPress={() => router.push('/credit-cards')} iconColor={colors.textMain} />
                <QuickAction styles={styles} icon="map" label="Viagens" onPress={() => router.push('/travels')} iconColor={colors.textMain} />
                <QuickAction styles={styles} icon="trending-up" label="Simulador" onPress={() => router.push('/simulation')} iconColor={colors.textMain} />
                <QuickAction styles={styles} icon="target" label="Minhas Metas" onPress={() => router.push('/goals')} iconColor={colors.textMain} />
                <QuickAction styles={styles} icon="activity" label="Mercado" onPress={() => router.push('/stocks')} iconColor={colors.textMain} />
                <QuickAction styles={styles} icon="pie-chart" label="Categorias" onPress={() => router.push('/new-category')} iconColor={colors.textMain} />
              </ScrollView>
            </View>

            {/* SELETOR DE MÊS */}
            <View style={styles.monthSelectorCard}>
              <TouchableOpacity onPress={() => changeMonth("prev")} style={{ padding: 8 }}>
                <Feather name="chevron-left" size={20} color={colors.primary} />
              </TouchableOpacity>
              <Text style={styles.monthSelectorText}>{monthName}</Text>
              <TouchableOpacity onPress={() => changeMonth("next")} style={{ padding: 8 }}>
                <Feather name="chevron-right" size={20} color={colors.primary} />
              </TouchableOpacity>
            </View>

            {/* ENTRADAS E SAÍDAS CARDS */}
            <View style={styles.summaryCardsRow}>
              <View style={[styles.summaryCard, { marginRight: 8 }]}>
                <View style={styles.summaryCardHeader}>
                  <View style={[styles.summaryIconWrapper, { backgroundColor: colors.primary + '1A' }]}>
                    <Feather name="arrow-up-right" color={colors.primary} size={16} />
                  </View>
                  <Text style={styles.summaryCardLabel}>Entradas</Text>
                </View>
                <Text style={styles.summaryCardValue}>
                  {isBalanceVisible ? `R$ ${formatCurrency(dashboardData.totalIncomeMonth)}` : "••••"}
                </Text>
              </View>

              <View style={[styles.summaryCard, { marginLeft: 8 }]}>
                <View style={styles.summaryCardHeader}>
                  <View style={[styles.summaryIconWrapper, { backgroundColor: colors.danger + '1A' }]}>
                    <Feather name="arrow-down-right" color={colors.danger} size={16} />
                  </View>
                  <Text style={styles.summaryCardLabel}>Saídas</Text>
                </View>
                <Text style={styles.summaryCardValue}>
                  {isBalanceVisible ? `R$ ${formatCurrency(dashboardData.totalExpenseMonth)}` : "••••"}
                </Text>
              </View>
            </View>

            {/* GRÁFICO DE PIZZA */}
            <View style={styles.chartCard}>
              <View style={styles.chartHeader}>
                <Text style={styles.chartTitle}>Gastos de {monthName.split(" ")[0]}</Text>
              </View>
              {dashboardData.chartData.length > 0 ? (
                <View style={styles.chartBody}>
                  <View style={styles.chartWrapper}>
                    <PieChart
                      key={colors.background}
                      data={dashboardData.chartData}
                      donut
                      innerRadius={45}
                      radius={65}
                      innerCircleColor="transparent"
                      centerLabelComponent={() => (
                        <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                          <Text style={styles.chartCenterLabel}>TOTAL</Text>
                          <Text style={styles.chartCenterValue}>
                            {isBalanceVisible ? `R$ ${formatCurrency(dashboardData.totalExpenseMonth)}` : "••••"}
                          </Text>
                        </View>
                      )}
                    />
                  </View>
                  <View style={styles.legendContainer}>
                    {dashboardData.chartData.slice(0, 4).map((item, index) => (
                      <View key={index} style={styles.legendRow}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <View style={[styles.legendDot, { backgroundColor: item.color }]} />
                          <Text style={styles.legendText} numberOfLines={1}>
                            {item.label}
                          </Text>
                        </View>
                        <Text style={styles.legendPercent}>{item.percent}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : (
                <View style={styles.chartEmpty}>
                  <Text style={{ fontSize: 13, fontWeight: '500', color: colors.textMuted }}>Sem despesas neste mês.</Text>
                </View>
              )}
            </View>

            {/* ÚLTIMAS TRANSAÇÕES */}
            <View>
              <View style={styles.listHeader}>
                <Text style={styles.listTitle}>Últimas Transações</Text>
                {transactions.length > 5 && (
                  <TouchableOpacity onPress={() => router.push("/all-transactions")} style={[styles.seeAllButton, { backgroundColor: colors.border + '80' }]}>
                    <Text style={[styles.seeAllText, { color: colors.primary }]}>Ver todas</Text>
                  </TouchableOpacity>
                )}
              </View>
              <View>
                {transactions.length === 0 ? (
                  <Text style={styles.emptyListText}>O seu histórico está vazio.</Text>
                ) : (
                  transactions
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .slice(0, 5)
                    .map((transaction) => (
                      <TransactionCard 
                        key={transaction.id} 
                        item={transaction} 
                        isBalanceVisible={isBalanceVisible} 
                        onLongPress={() => setTransactionToDelete(transaction)} 
                        onPress={() => setSelectedTransaction(transaction)} 
                      />
                    ))
                )}
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {/* MODAL DE DETALHES DA TRANSAÇÃO */}
      <Modal
        visible={!!selectedTransaction}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedTransaction(null)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setSelectedTransaction(null)}
          />
          <View style={[styles.modalContent, { paddingBottom: Math.max(insets.bottom + 20, 40) }]}>
            
            <View style={styles.modalDragIndicator} />

            {selectedTransaction && (
              <View>
                {/* Header: Ícone e Categoria */}
                <View style={styles.modalCatHeader}>
                  <View style={[
                    styles.modalCatIconWrapper, 
                    {
                      backgroundColor: selectedTransaction.categoryColor ? `${selectedTransaction.categoryColor}15` : colors.border,
                      borderColor: selectedTransaction.categoryColor ? `${selectedTransaction.categoryColor}30` : colors.border,
                    }
                  ]}>
                    <Feather
                      name={(selectedTransaction.categoryIcon as any) || (selectedTransaction.type === "INCOME" ? "arrow-up-circle" : "arrow-down-circle")}
                      size={22}
                      color={selectedTransaction.categoryColor || colors.textMuted}
                    />
                  </View>
                  <Text style={styles.modalCatName}>
                    {selectedTransaction.categoryName || (selectedTransaction.type === "INCOME" ? "Receita" : "Despesa")}
                  </Text>
                </View>

                {/* Valor */}
                <View style={styles.modalValueContainer}>
                  <Text style={[styles.modalValue, { color: selectedTransaction.type === "EXPENSE" ? colors.danger : colors.primary }]}>
                    {selectedTransaction.type === "EXPENSE" ? "-" : "+"} R$ {formatCurrency(selectedTransaction.amount)}
                  </Text>
                  {selectedTransaction.originalCurrency && selectedTransaction.originalCurrency !== "BRL" && (
                    <Text style={styles.modalOriginalValue}>
                      Valor original: {selectedTransaction.originalAmount} {selectedTransaction.originalCurrency}
                    </Text>
                  )}
                </View>

                {/* Detalhes Textuais */}
                <View style={styles.modalDetailsList}>
                  <View>
                    <Text style={styles.modalDetailLabel}>Descrição</Text>
                    <Text style={styles.modalDetailText} numberOfLines={0}>
                      {selectedTransaction.description}
                    </Text>
                  </View>

                  <View>
                    <Text style={styles.modalDetailLabel}>Data e Hora</Text>
                    <Text style={[styles.modalDetailText, { fontSize: 15, textTransform: 'capitalize' }]}>
                      {formatDetailedDate(selectedTransaction.date)}
                    </Text>
                  </View>

                  {selectedTransaction.type === "EXPENSE" && selectedTransaction.splitWithCount && selectedTransaction.splitWithCount > 1 && (
                    <View style={[styles.splitBadge, { backgroundColor: colors.primary + '1A', borderColor: colors.primary + '33' }]}>
                      <Feather name="users" size={20} color={colors.primary} style={{ marginRight: 12 }} />
                      <View>
                        <Text style={{ fontWeight: 'bold', color: colors.primary }}>Conta Dividida</Text>
                        <Text style={{ fontSize: 12, color: colors.primary, opacity: 0.8 }}>
                          Dividido com mais {selectedTransaction.splitWithCount - 1} pessoa(s).
                        </Text>
                      </View>
                    </View>
                  )}
                </View>

                {/* Botões de Ação */}
                <View style={styles.modalActionsRow}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setSelectedTransaction(null)}
                    style={styles.btnSecondary}
                  >
                    <Text style={{ fontWeight: 'bold', color: colors.textMain }}>Fechar</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setTransactionToDelete(selectedTransaction)}
                    style={[styles.btnDanger, { backgroundColor: colors.danger + '1A', borderColor: colors.danger + '33' }]}
                  >
                    <Feather name="trash-2" size={18} color={colors.danger} style={{ marginRight: 8 }} />
                    <Text style={{ fontWeight: 'bold', color: colors.danger }}>Apagar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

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