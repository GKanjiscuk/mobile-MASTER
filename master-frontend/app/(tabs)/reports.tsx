import React, { useState, useCallback } from "react";
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { getStyles } from "../../styles/reports.styles";
import { useThemeColors } from "../../hooks/use-theme-colors";
import { apiFetch } from "@/services/api";
import { CustomAlert } from "../../components/ui/CustomAlert";

// ✅ IMPORTAÇÃO DO NOVO COMPONENTE DE PROJEÇÃO
import { SavingsProjection } from "../../components/ui/SavingsProjection";

interface SubscriptionSuggestion {
  description: string;
  approximateAmount: number;
  categoryId: string;
}

interface CategoryAnomaly {
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
  currentMonthSpend: number;
  averageSpend: number;
  threshold: number;
}

interface CategoryExpenseDetail {
  categoryName: string;
  color: string;
  icon: string;
  amount: number;
  percentage: number;
}

interface OverviewReport {
  currentIncome: number;
  currentExpense: number;
  balance: number;
  expenseComparisonPercentage: number;
  topExpenses: CategoryExpenseDetail[];
}

interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export default function ReportsScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const styles = getStyles(colors);

  const [activeTab, setActiveTab] = useState<"OVERVIEW" | "SUBS" | "INSIGHTS">("OVERVIEW");
  
  const [overview, setOverview] = useState<OverviewReport | null>(null);
  const [activeSubs, setActiveSubs] = useState<SubscriptionSuggestion[]>([]);
  const [suggestedSubs, setSuggestedSubs] = useState<SubscriptionSuggestion[]>([]);
  const [anomalies, setAnomalies] = useState<CategoryAnomaly[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [currentBalance, setCurrentBalance] = useState<number>(0);
  
  const [isLoading, setIsLoading] = useState(true);
  
  const [actionPayload, setActionPayload] = useState<{ type: "MARK" | "CANCEL", description: string } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [catRes, activeRes, suggRes, anomaliesRes, overviewRes, txRes] = await Promise.all([
        apiFetch("/categories", { method: "GET" }),
        apiFetch("/transactions/subscriptions/active", { method: "GET" }),
        apiFetch("/transactions/subscriptions/suggestions", { method: "GET" }),
        apiFetch("/transactions/insights/anomalies", { method: "GET" }),
        apiFetch("/transactions/reports/overview", { method: "GET" }),
        apiFetch("/transactions", { method: "GET" }) // Busca transações para calcular Saldo Geral
      ]);

      if (catRes.ok) setCategories(await catRes.json());
      if (activeRes.ok) setActiveSubs(await activeRes.json());
      if (suggRes.ok) setSuggestedSubs(await suggRes.json());
      if (anomaliesRes.ok) setAnomalies(await anomaliesRes.json());
      if (overviewRes.ok) setOverview(await overviewRes.json());
      
      if (txRes.ok) {
        const allTx = await txRes.json();
        let total = 0;
        allTx.forEach((tx: any) => {
          if (tx.type === "INCOME") total += tx.amount;
          else total -= tx.amount;
        });
        setCurrentBalance(total);
      }
    } catch (error) {
      console.error("Erro ao carregar relatórios:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const executeAction = async () => {
    if (!actionPayload) return;
    setIsProcessing(true);
    try {
      const endpoint = actionPayload.type === "MARK" 
        ? "/transactions/subscriptions/mark" 
        : "/transactions/subscriptions/cancel";
        
      const res = await apiFetch(`${endpoint}?description=${encodeURIComponent(actionPayload.description)}`, { method: "PUT" });
      if (res.ok) await loadData();
    } catch (error) {
      console.error(error);
    } finally {
      setIsProcessing(false);
      setActionPayload(null);
    }
  };

  const formatCurrency = (value: number) => {
    const safeValue = Number(value) || 0;
    return safeValue.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const renderSubscriptionCard = (item: SubscriptionSuggestion, isActive: boolean) => {
    const cat = categories.find(c => c.id === item.categoryId);
    const safeIcon = String(cat?.icon || "refresh-cw");
    const safeColor = String(cat?.color || colors.primary);

    return (
      <View key={item.description} style={styles.cardContainer}>
        <View style={styles.cardLeft}>
          <View style={styles.cardIconWrapper}>
            <Feather name={safeIcon as any} size={20} color={safeColor} />
          </View>

          <View style={styles.cardTextWrapper}>
            <Text style={styles.cardTitle} numberOfLines={1}>{item.description}</Text>
            <View style={styles.cardSubContainer}>
              <Text style={styles.cardAmount}>≈ R$ {formatCurrency(item.approximateAmount)}</Text>
              <Text style={styles.cardPerMonth}>/mês</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          disabled={isProcessing}
          onPress={() => setActionPayload({ type: isActive ? "CANCEL" : "MARK", description: item.description })}
          style={[styles.actionButton, isActive ? styles.actionButtonActive : styles.actionButtonInactive]}
        >
          {isProcessing ? (
            <ActivityIndicator size="small" color={isActive ? colors.danger : colors.primary} />
          ) : (
            <Feather name={isActive ? "trash-2" : "plus"} size={18} color={isActive ? colors.danger : colors.primary} />
          )}
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      
      <View style={styles.headerContainer}>
        <Text style={styles.title}>Relatórios</Text>
        <Text style={styles.descriptionText}>
          Acompanhe o seu panorama financeiro ao detalhe.
        </Text>

        <View style={styles.tabContainer}>
          <TouchableOpacity 
            onPress={() => setActiveTab("OVERVIEW")} 
            style={[styles.tabButton, activeTab === "OVERVIEW" ? styles.tabButtonActive : styles.tabButtonInactive]}
          >
            <Text style={[styles.tabText, activeTab === "OVERVIEW" ? styles.tabTextActive : styles.tabTextInactive]}>Visão Geral</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={() => setActiveTab("SUBS")} 
            style={[styles.tabButton, activeTab === "SUBS" ? styles.tabButtonActive : styles.tabButtonInactive]}
          >
            <Text style={[styles.tabText, activeTab === "SUBS" ? styles.tabTextActive : styles.tabTextInactive]}>Assinaturas</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={() => setActiveTab("INSIGHTS")} 
            style={[styles.tabButton, activeTab === "INSIGHTS" ? styles.tabButtonActive : styles.tabButtonInactive]}
          >
            <Text style={[styles.tabText, activeTab === "INSIGHTS" ? styles.tabTextActive : styles.tabTextInactive]}>Insights</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {isLoading ? (
          <ActivityIndicator size="large" color={colors.primary} style={styles.loading} />
        ) : activeTab === "OVERVIEW" && overview ? (
          
          <View>
             <Text style={styles.descriptionText}>Resumo financeiro do seu mês atual.</Text>
             
             {/* Cards de Entradas e Saídas */}
             <View style={styles.overviewGrid}>
                <View style={styles.overviewCard}>
                  <Text style={styles.overviewCardTitle}>Entradas</Text>
                  <Text style={[styles.overviewCardValue, styles.textPositive]}>R$ {formatCurrency(overview.currentIncome)}</Text>
                </View>
                <View style={styles.overviewCard}>
                  <Text style={styles.overviewCardTitle}>Saídas</Text>
                  <Text style={[styles.overviewCardValue, styles.textNegative]}>R$ {formatCurrency(overview.currentExpense)}</Text>
                </View>
             </View>

             {/* Card de Balanço Mensal */}
             <View style={styles.balanceCard}>
                <Text style={styles.balanceTitle}>Balanço do Mês</Text>
                <Text style={[styles.balanceValue, overview.balance >= 0 ? styles.textPositive : styles.textNegative]}>
                  R$ {formatCurrency(overview.balance)}
                </Text>
                {overview.expenseComparisonPercentage !== 0 && (
                   <Text style={styles.comparisonText}>
                      {overview.expenseComparisonPercentage > 0 
                        ? `Atenção: Gastou ${overview.expenseComparisonPercentage.toFixed(1)}% a mais que no mês passado.`
                        : `Parabéns: Gastou ${Math.abs(overview.expenseComparisonPercentage).toFixed(1)}% a menos que no mês passado.`}
                   </Text>
                )}
             </View>

             {/* ✅ GRÁFICO DE PROJEÇÃO (RF24) */}
             <View style={{ marginHorizontal: 24, marginTop: 10 }}>
                <SavingsProjection 
                  currentBalance={currentBalance} 
                  monthlySavings={overview.balance} 
                />
             </View>

             <View style={styles.sectionMargin}>
                <View style={styles.sectionTitleContainer}>
                   <Text style={styles.sectionTitleText}>Top 5 Despesas</Text>
                </View>

                {overview.topExpenses.length === 0 ? (
                   <View style={styles.emptyContainer}>
                      <Feather name="bar-chart-2" size={32} color={colors.textMuted} style={styles.emptyIcon} />
                      <Text style={styles.emptyTitle}>Sem dados</Text>
                      <Text style={styles.emptyText}>Você ainda não registrou despesas neste mês.</Text>
                   </View>
                ) : (
                   overview.topExpenses.map((expense, idx) => (
                      <View key={idx} style={styles.rankingCard}>
                         <View style={[styles.rankingIcon, { borderColor: expense.color }]}>
                            <Feather name={expense.icon as any} size={18} color={expense.color} />
                         </View>
                         <View style={styles.rankingInfo}>
                            <View style={styles.rankingHeader}>
                               <Text style={styles.rankingName}>{expense.categoryName}</Text>
                               <Text style={styles.rankingAmount}>R$ {formatCurrency(expense.amount)}</Text>
                            </View>
                            <View style={styles.rankingBarBg}>
                               <View style={[styles.rankingBarFill, { width: `${expense.percentage}%`, backgroundColor: expense.color }]} />
                            </View>
                            <Text style={styles.rankingPercent}>{expense.percentage.toFixed(1)}% dos gastos</Text>
                         </View>
                      </View>
                   ))
                )}
             </View>

          </View>

        ) : activeTab === "SUBS" ? (
          
          <View>
            <Text style={styles.descriptionText}>Para auxiliar no controle de gastos, estes valores serão debitados automaticamente todo mês.</Text>

            {suggestedSubs.length > 0 && (
              <View style={styles.sectionMargin}>
                <View style={styles.sectionTitleContainer}>
                  <View style={styles.iconWrapperBlue}>
                    <Feather name="zap" size={14} color={colors.primary} />
                  </View>
                  <Text style={styles.sectionTitleText}>Gastos recorrentes identificados</Text>
                </View>
                {suggestedSubs.map(item => renderSubscriptionCard(item, false))}
              </View>
            )}

            <View style={styles.sectionMargin}>
              <Text style={styles.subSectionTitle}>
                Ativas Atualmente ({activeSubs.length})
              </Text>
              
              {activeSubs.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Feather name="check-circle" size={32} color={colors.textMuted} style={styles.emptyIcon} />
                  <Text style={styles.emptyTitle}>Nenhum gasto fixo</Text>
                  <Text style={styles.emptyText}>
                    Você ainda não tem assinaturas ativas. Ative sugestões acima ou marque compras como &quot;Fixo&quot;.
                  </Text>
                </View>
              ) : (
                activeSubs.map(item => renderSubscriptionCard(item, true))
              )}
            </View>
          </View>
          
        ) : (
          
          <View>
            <Text style={styles.descriptionText}>
              O MASTER analisa o seu comportamento financeiro passado e alerta-o sobre gastos excessivos em categorias específicas.
            </Text>

            {anomalies.length === 0 ? (
              <View style={styles.emptyContainerInsights}>
                <Feather name="shield" size={32} color={colors.primary} style={styles.emptyIconInsights} />
                <Text style={styles.emptyTitleInsights}>Tudo sob controle!</Text>
                <Text style={styles.emptyTextInsights}>
                  Não detectamos nenhum gasto alto incomum este mês em relação ao seu histórico recente.
                </Text>
              </View>
            ) : (
              <View>
                <View style={styles.sectionTitleContainer}>
                  <View style={styles.iconWrapperRed}>
                    <Feather name="alert-triangle" size={14} color={colors.danger} />
                  </View>
                  <Text style={styles.sectionTitleText}>Atenção a estes gastos</Text>
                </View>

                {anomalies.map((anomaly, idx) => {
                  const safeAverage = Number(anomaly.averageSpend) > 0 ? Number(anomaly.averageSpend) : 1;
                  const safeCurrent = Number(anomaly.currentMonthSpend) > 0 ? Number(anomaly.currentMonthSpend) : 1;
                  const percentageAbove = Math.round(Math.max(0, ((safeCurrent - safeAverage) / safeAverage) * 100));
                  const barWidth = Math.round(Math.min(Math.max((safeAverage / safeCurrent) * 100, 0), 100));

                  const safeAnomalyIcon = String(anomaly.categoryIcon || "alert-circle");
                  const safeAnomalyColor = String(anomaly.categoryColor || colors.danger);

                  return (
                    <View key={idx} style={styles.anomalyCard}>
                      <View style={styles.anomalySideBar} />
                      
                      <View style={styles.anomalyHeader}>
                        <View style={styles.anomalyIconWrapper}>
                          <Feather name={safeAnomalyIcon as any} size={18} color={safeAnomalyColor} />
                        </View>
                        <View>
                          <Text style={styles.anomalyTitle}>{anomaly.categoryName}</Text>
                          <Text style={styles.anomalyAlertText}>+{percentageAbove}% acima da sua média</Text>
                        </View>
                      </View>

                      <Text style={styles.anomalyDescription}>
                        Você já gastou <Text style={styles.boldMain}>R$ {formatCurrency(anomaly.currentMonthSpend)}</Text> com {anomaly.categoryName} este mês. Normalmente, o seu gasto médio é de <Text style={styles.boldMain}>R$ {formatCurrency(anomaly.averageSpend)}</Text>.
                      </Text>

                      <View style={styles.progressBarContainer}>
                        <View style={styles.progressBarFull} />
                        <View style={[styles.progressBarAverage, { width: `${barWidth}%` }]} />
                      </View>
                      
                      <View style={styles.progressLabelsContainer}>
                        <Text style={styles.progressLabelLeft}>Sua Média</Text>
                        <Text style={styles.progressLabelRight}>Gasto Atual</Text>
                      </View>

                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      <CustomAlert
        visible={actionPayload !== null}
        title={actionPayload ? (actionPayload.type === "MARK" ? "Ativar Assinatura" : "Cancelar Assinatura") : "Aguarde"}
        message={actionPayload ? (actionPayload.type === "MARK" 
          ? `Deseja marcar essa despesa como fixa mensal?` 
          : `Deseja parar de monitorizar como despesa fixa?`) : ""}
        type="confirm"
        confirmText={isProcessing ? "Processando..." : "Confirmar"}
        onClose={() => setActionPayload(null)}
        onConfirm={executeAction}
      />

    </View>
  );
}