import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Print from 'expo-print';
import { useFocusEffect } from "expo-router";
import * as Sharing from 'expo-sharing';
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, Modal, ScrollView, Switch, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { apiFetch } from "@/services/api";
import { LineChart } from "react-native-gifted-charts";
import { CustomAlert } from "../../components/ui/CustomAlert";
import { SavingsProjection } from "../../components/ui/SavingsProjection";
import { useThemeColors } from "../../hooks/use-theme-colors";
import { getStyles } from "../../styles/reports.styles";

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
  isIncome?: boolean; 
}

interface CategoryTrend {
  name: string;
  color: string;
  amount: number;
}

interface MonthlyTrend {
  month: string;
  total: number;
  categories: CategoryTrend[];
}

interface ReportFilters {
  keyword: string;
  type: "ALL" | "INCOME" | "EXPENSE";
  categories: string[]; 
  onlyWeekends: boolean;
}

interface SavedReport {
  id: string;
  name: string;
  filters: ReportFilters;
}

export default function ReportsScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const styles = getStyles(colors);

  const mainScrollRef = useRef<ScrollView>(null); 

  const [activeTab, setActiveTab] = useState<"OVERVIEW" | "CUSTOM" | "SUBS" | "INSIGHTS">("OVERVIEW");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("ALL"); 
  
  const [overview, setOverview] = useState<OverviewReport | null>(null);
  const [activeSubs, setActiveSubs] = useState<SubscriptionSuggestion[]>([]);
  const [suggestedSubs, setSuggestedSubs] = useState<SubscriptionSuggestion[]>([]);
  const [anomalies, setAnomalies] = useState<CategoryAnomaly[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [trends, setTrends] = useState<MonthlyTrend[]>([]);
  const [allTransactions, setAllTransactions] = useState<any[]>([]);
  
  const [currentBalance, setCurrentBalance] = useState<number>(0);
  const [historyMonths, setHistoryMonths] = useState<number>(1); 
  
  const [isLoading, setIsLoading] = useState(true);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  
  const [actionPayload, setActionPayload] = useState<{ type: "MARK" | "CANCEL", description: string } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const [savedReports, setSavedReports] = useState<SavedReport[]>([]);
  const [showBuilderModal, setShowBuilderModal] = useState(false);
  const [activeReport, setActiveReport] = useState<SavedReport | null>(null);
  
  const [builderName, setBuilderName] = useState("");
  const [builderKeyword, setBuilderKeyword] = useState("");
  const [builderType, setBuilderType] = useState<"ALL" | "INCOME" | "EXPENSE">("ALL");
  const [builderCategories, setBuilderCategories] = useState<string[]>([]);
  const [builderWeekends, setBuilderWeekends] = useState(false);

  useEffect(() => {
    const loadSavedReports = async () => {
      try {
        const stored = await AsyncStorage.getItem("@master_saved_reports");
        if (stored) setSavedReports(JSON.parse(stored));
      } catch (e) {
        console.error("Erro ao carregar relatórios", e);
      }
    };
    loadSavedReports();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [catRes, activeRes, suggRes, anomaliesRes, overviewRes, txRes, trendsRes] = await Promise.all([
        apiFetch("/categories", { method: "GET" }),
        apiFetch("/transactions/subscriptions/active", { method: "GET" }),
        apiFetch("/transactions/subscriptions/suggestions", { method: "GET" }),
        apiFetch("/transactions/insights/anomalies", { method: "GET" }),
        apiFetch("/transactions/reports/overview", { method: "GET" }),
        apiFetch("/transactions", { method: "GET" }),
        apiFetch("/transactions/reports/trends", { method: "GET" }) 
      ]);

      if (catRes.ok) setCategories(await catRes.json());
      if (activeRes.ok) setActiveSubs(await activeRes.json());
      if (suggRes.ok) setSuggestedSubs(await suggRes.json());
      if (anomaliesRes.ok) setAnomalies(await anomaliesRes.json());
      if (overviewRes.ok) setOverview(await overviewRes.json());
      
      if (trendsRes.ok) {
        setTrends(await trendsRes.json());
      } else {
        setTrends([]); 
      }
      
      if (txRes.ok) {
        const allTx = await txRes.json();
        setAllTransactions(allTx);
        
        let total = 0;
        let oldestDate = new Date(); 
        
        allTx.forEach((tx: any) => {
          if (tx.type === "INCOME") total += tx.amount;
          else total -= tx.amount;
          const txDate = new Date(tx.date);
          if (txDate < oldestDate) oldestDate = txDate;
        });

        const today = new Date();
        let monthsDiff = (today.getFullYear() - oldestDate.getFullYear()) * 12 + (today.getMonth() - oldestDate.getMonth()) + 1;
        if (monthsDiff < 1) monthsDiff = 1; 

        setCurrentBalance(total);
        setHistoryMonths(monthsDiff); 
      }
    } catch {
      console.error("Erro ao carregar relatórios");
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

  const generatePDF = async () => {
    if (!overview) return;
    setIsGeneratingPDF(true);

    try {
      const currentDate = new Date().toLocaleDateString("pt-BR", { day: '2-digit', month: 'long', year: 'numeric' });
      
      const topExpensesHtml = overview.topExpenses.map(exp => `
        <tr>
          <td style="padding: 12px; border-bottom: 1px solid #E5E5EA;">${exp.categoryName}</td>
          <td style="padding: 12px; border-bottom: 1px solid #E5E5EA; text-align: right; color: #FF3B30; font-weight: bold;">
            R$ ${formatCurrency(exp.amount)}
          </td>
          <td style="padding: 12px; border-bottom: 1px solid #E5E5EA; text-align: right;">${exp.percentage.toFixed(1)}%</td>
        </tr>
      `).join('');

      const htmlContent = `
        <html>
          <head>
            <style>
              body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 40px; color: #1C1C1E; }
              .header { text-align: center; margin-bottom: 40px; border-bottom: 2px solid #00D6BA; padding-bottom: 20px; }
              .title { font-size: 28px; font-weight: bold; margin: 0; color: #00D6BA; }
              .subtitle { font-size: 14px; color: #8E8E93; margin-top: 8px; }
              .summary-box { background-color: #F2F2F7; padding: 24px; border-radius: 12px; margin-bottom: 40px; }
              .summary-row { display: flex; justify-content: space-between; margin-bottom: 12px; font-size: 16px; }
              .value-positive { color: #00D6BA; font-weight: bold; }
              .value-negative { color: #FF3B30; font-weight: bold; }
              table { width: 100%; border-collapse: collapse; margin-top: 20px; }
              th { text-align: left; padding: 12px; background-color: #F2F2F7; color: #8E8E93; font-size: 12px; text-transform: uppercase; }
              .footer { margin-top: 60px; text-align: center; font-size: 12px; color: #8E8E93; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1 class="title">Relatório de Despesas Consolidado</h1>
              <p class="subtitle">Gerado em ${currentDate} via MASTER App</p>
            </div>
            
            <div class="summary-box">
              <h2 style="margin-top: 0; font-size: 18px; border-bottom: 1px solid #E5E5EA; padding-bottom: 12px;">Resumo Financeiro</h2>
              <div class="summary-row">
                <span>Total de Entradas:</span>
                <span class="value-positive">R$ ${formatCurrency(overview.currentIncome)}</span>
              </div>
              <div class="summary-row">
                <span>Total de Saídas (Despesas):</span>
                <span class="value-negative">R$ ${formatCurrency(overview.currentExpense)}</span>
              </div>
              <div class="summary-row" style="margin-top: 20px; padding-top: 12px; border-top: 1px dotted #8E8E93;">
                <span style="font-weight: bold;">Balanço do Período:</span>
                <span style="font-weight: bold; color: ${overview.balance >= 0 ? '#00D6BA' : '#FF3B30'}">R$ ${formatCurrency(overview.balance)}</span>
              </div>
            </div>

            <h2 style="font-size: 18px;">Detalhamento por Categorias (Dedutíveis/Gastos)</h2>
            <table>
              <thead>
                <tr>
                  <th>Categoria</th>
                  <th style="text-align: right;">Valor Registrado</th>
                  <th style="text-align: right;">Representatividade</th>
                </tr>
              </thead>
              <tbody>
                ${topExpensesHtml}
              </tbody>
            </table>

            <div class="footer">
              <p>Este documento é um consolidado gerado automaticamente pelo sistema.</p>
              <p>Pode ser utilizado para conferência e auxílio na Declaração de Imposto de Renda.</p>
            </div>
          </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html: htmlContent });
      await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
      
    } catch {
      Alert.alert("Erro", "Não foi possível gerar o PDF.");
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const seedDatabase = async () => {
    setIsLoading(true);
    try {
      const res = await apiFetch("/transactions/seed", { method: "POST" });
      if (res.ok) {
        Alert.alert("Sucesso!", "6 meses de dados gerados com sucesso!");
        await loadData(); 
      } else {
        Alert.alert("Erro", "Falha ao popular o banco.");
      }
    } catch {
      Alert.alert("Erro", "Falha de conexão com o servidor.");
    } finally {
      setIsLoading(false);
    }
  };

  const chartData = useMemo(() => {
    return trends.slice().reverse().map((t) => {
      let value = 0;
      if (selectedCategoryFilter === "ALL") {
        value = t.total;
      } else {
        const categoryData = t.categories.find(c => c.name === selectedCategoryFilter);
        value = categoryData ? categoryData.amount : 0;
      }

      return {
        value,
        label: t.month.split("/")[0], 
        dataPointText: `R$ ${value.toFixed(0)}`,
        textColor: colors.textMain, 
        textShiftY: -20, 
      };
    });
  }, [trends, selectedCategoryFilter, colors.textMain]);

  const reportResults = useMemo(() => {
    if (!activeReport) return { transactions: [], total: 0 };
    
    const filtered = allTransactions.filter((tx) => {
      const { keyword, type, categories: filterCats, onlyWeekends } = activeReport.filters;
      
      if (keyword && !tx.description?.toLowerCase().includes(keyword.toLowerCase())) return false;
      if (type !== "ALL" && tx.type !== type) return false;
      
      const legacyCategory = (activeReport.filters as any).categoryName;
      const targetCategories = filterCats || (legacyCategory && legacyCategory !== "ALL" ? [legacyCategory] : []);
      
      if (targetCategories.length > 0 && !targetCategories.includes(tx.categoryName)) return false;
      
      if (onlyWeekends) {
        const day = new Date(tx.date).getDay();
        if (day !== 0 && day !== 6) return false; 
      }
      return true;
    });

    const total = filtered.reduce((acc, curr) => acc + (curr.type === "INCOME" ? curr.amount : -curr.amount), 0);
    return { transactions: filtered, total };
  }, [activeReport, allTransactions]);

  // ✅ NOVA FUNÇÃO: Exporta apenas o relatório customizado atual para PDF
  const generateCustomReportPDF = async () => {
    if (!activeReport || !reportResults) return;
    setIsGeneratingPDF(true);

    try {
      const currentDate = new Date().toLocaleDateString("pt-BR", { day: '2-digit', month: 'long', year: 'numeric' });

      const transactionsHtml = reportResults.transactions.map(tx => `
        <tr>
          <td style="padding: 12px; border-bottom: 1px solid #E5E5EA;">${new Date(tx.date).toLocaleDateString('pt-BR')}</td>
          <td style="padding: 12px; border-bottom: 1px solid #E5E5EA;">
            <strong>${tx.description}</strong><br/>
            <span style="color: #8E8E93; font-size: 12px;">${tx.categoryName}</span>
          </td>
          <td style="padding: 12px; border-bottom: 1px solid #E5E5EA; text-align: right; color: ${tx.type === 'INCOME' ? '#00D6BA' : '#FF3B30'}; font-weight: bold;">
            ${tx.type === 'INCOME' ? '+' : '-'} R$ ${formatCurrency(tx.amount)}
          </td>
        </tr>
      `).join('');

      const filtersHtml = `
        <p><strong>Tipo:</strong> ${activeReport.filters.type === "ALL" ? "Todos" : activeReport.filters.type === "INCOME" ? "Entradas" : "Saídas"}</p>
        <p><strong>Categorias:</strong> ${activeReport.filters.categories && activeReport.filters.categories.length > 0 ? activeReport.filters.categories.join(', ') : "Todas"}</p>
        ${activeReport.filters.keyword ? `<p><strong>Palavra-chave:</strong> ${activeReport.filters.keyword}</p>` : ""}
        ${activeReport.filters.onlyWeekends ? `<p><strong>Apenas Fins de Semana:</strong> Sim</p>` : ""}
      `;

      const htmlContent = `
        <html>
          <head>
            <style>
              body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 40px; color: #1C1C1E; }
              .header { text-align: center; margin-bottom: 40px; border-bottom: 2px solid #00D6BA; padding-bottom: 20px; }
              .title { font-size: 28px; font-weight: bold; margin: 0; color: #00D6BA; }
              .subtitle { font-size: 14px; color: #8E8E93; margin-top: 8px; }
              .summary-box { background-color: #F2F2F7; padding: 24px; border-radius: 12px; margin-bottom: 40px; }
              .summary-row { display: flex; justify-content: space-between; margin-bottom: 12px; font-size: 16px; font-weight: bold;}
              table { width: 100%; border-collapse: collapse; margin-top: 20px; }
              th { text-align: left; padding: 12px; background-color: #E5E5EA; color: #1C1C1E; font-size: 12px; text-transform: uppercase; }
              .footer { margin-top: 60px; text-align: center; font-size: 12px; color: #8E8E93; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1 class="title">${activeReport.name}</h1>
              <p class="subtitle">Relatório Customizado MASTER - Gerado em ${currentDate}</p>
            </div>

            <div class="summary-box">
              <h2 style="margin-top: 0; font-size: 18px; border-bottom: 1px solid #E5E5EA; padding-bottom: 12px;">Resumo e Filtros</h2>
              <div style="font-size: 14px; color: #1C1C1E; margin-bottom: 20px;">
                ${filtersHtml}
              </div>
              <div class="summary-row" style="padding-top: 12px; border-top: 1px dotted #8E8E93;">
                <span>Balanço do Relatório:</span>
                <span style="color: ${reportResults.total >= 0 ? '#00D6BA' : '#FF3B30'};">R$ ${formatCurrency(reportResults.total)}</span>
              </div>
              <div class="summary-row" style="margin-top: 4px; font-size: 14px; font-weight: normal; color: #8E8E93;">
                <span>Transações Encontradas:</span>
                <span>${reportResults.transactions.length}</span>
              </div>
            </div>

            <h2 style="font-size: 18px;">Lançamentos Filtrados</h2>
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Descrição</th>
                  <th style="text-align: right;">Valor</th>
                </tr>
              </thead>
              <tbody>
                ${transactionsHtml || '<tr><td colspan="3" style="text-align: center; padding: 20px; color: #8E8E93;">Nenhuma transação encontrada.</td></tr>'}
              </tbody>
            </table>

            <div class="footer">
              <p>Este documento foi gerado a partir dos filtros personalizados configurados no seu aplicativo.</p>
            </div>
          </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html: htmlContent });
      await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });

    } catch (error) {
      Alert.alert("Erro", "Não foi possível gerar o PDF do relatório.");
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const toggleBuilderCategory = (catName: string) => {
    if (catName === "ALL") {
      setBuilderCategories([]);
      return;
    }
    setBuilderCategories(prev => {
      if (prev.includes(catName)) {
        return prev.filter(c => c !== catName);
      } else {
        return [...prev, catName];
      }
    });
  };

  const saveCustomReport = async () => {
    if (!builderName.trim()) {
      Alert.alert("Aviso", "Dê um nome ao seu relatório.");
      return;
    }

    const newReport: SavedReport = {
      id: Date.now().toString(),
      name: builderName.trim(),
      filters: {
        keyword: builderKeyword.trim(),
        type: builderType,
        categories: builderCategories,
        onlyWeekends: builderWeekends
      }
    };

    const updatedList = [...savedReports, newReport];
    setSavedReports(updatedList);
    await AsyncStorage.setItem("@master_saved_reports", JSON.stringify(updatedList));
    
    setShowBuilderModal(false);
    setBuilderName(""); setBuilderKeyword(""); setBuilderType("ALL"); setBuilderCategories([]); setBuilderWeekends(false);
    Alert.alert("Sucesso", "Relatório customizado salvo com sucesso!");
  };

  const deleteReport = async (id: string) => {
    const updatedList = savedReports.filter(r => r.id !== id);
    setSavedReports(updatedList);
    await AsyncStorage.setItem("@master_saved_reports", JSON.stringify(updatedList));
  };


  const maxExpense = Math.max(...chartData.map(t => t.value), 100); 
  const roundMultiplier = maxExpense > 2000 ? 1000 : (maxExpense > 500 ? 500 : 100);
  const niceMaxExpense = Math.ceil(maxExpense / roundMultiplier) * roundMultiplier + (roundMultiplier / 2); 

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
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <Text style={styles.title}>Relatórios</Text>
          
          <View style={{ flexDirection: 'row', gap: 8 }}>
            

            <TouchableOpacity 
              onPress={generatePDF} 
              disabled={isGeneratingPDF || !overview}
              style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}
            >
              {isGeneratingPDF ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Feather name="printer" size={18} color={colors.primary} />
              )}
            </TouchableOpacity>
          </View>
        </View>
        
        <Text style={styles.descriptionText}>
          Acompanhe o seu panorama financeiro ao detalhe.
        </Text>

        <View style={styles.tabContainer}>
          <TouchableOpacity onPress={() => {setActiveTab("OVERVIEW"); setActiveReport(null);}} style={[styles.tabButton, activeTab === "OVERVIEW" ? styles.tabButtonActive : styles.tabButtonInactive]}>
            <Text style={[styles.tabText, activeTab === "OVERVIEW" ? styles.tabTextActive : styles.tabTextInactive]}>Visão Geral</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setActiveTab("CUSTOM")} style={[styles.tabButton, activeTab === "CUSTOM" ? styles.tabButtonActive : styles.tabButtonInactive]}>
            <Text style={[styles.tabText, activeTab === "CUSTOM" ? styles.tabTextActive : styles.tabTextInactive]}>Filtros</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => {setActiveTab("SUBS"); setActiveReport(null);}} style={[styles.tabButton, activeTab === "SUBS" ? styles.tabButtonActive : styles.tabButtonInactive]}>
            <Text style={[styles.tabText, activeTab === "SUBS" ? styles.tabTextActive : styles.tabTextInactive]}>Fixos</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => {setActiveTab("INSIGHTS"); setActiveReport(null);}} style={[styles.tabButton, activeTab === "INSIGHTS" ? styles.tabButtonActive : styles.tabButtonInactive]}>
            <Text style={[styles.tabText, activeTab === "INSIGHTS" ? styles.tabTextActive : styles.tabTextInactive]}>Insights</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        ref={mainScrollRef} 
        contentContainerStyle={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
      >
        
        {isLoading ? (
          <ActivityIndicator size="large" color={colors.primary} style={styles.loading} />
        ) : activeTab === "OVERVIEW" && overview ? (
          
          <View>
             <Text style={styles.descriptionText}>Resumo financeiro do seu mês atual.</Text>
             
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

             <View style={styles.sectionMargin}>
                <SavingsProjection 
                  currentBalance={currentBalance} 
                  monthlySavings={overview.balance} 
                  historyMonthsCount={historyMonths}
                />
             </View>

             <View style={styles.sectionMargin}>
               <View style={styles.sectionTitleContainer}>
                  <Text style={styles.sectionTitleText}>Evolução de Gastos</Text>
               </View>

               <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false} 
                  style={styles.chipsContainer}
               >
                 <TouchableOpacity 
                    onPress={() => setSelectedCategoryFilter("ALL")}
                    style={[styles.chip, selectedCategoryFilter === "ALL" && styles.chipActive]}
                 >
                   <Text style={selectedCategoryFilter === "ALL" ? styles.chipTextActive : styles.chipText}>Todas</Text>
                 </TouchableOpacity>

                 {categories.filter(c => {
                   const isIncomeCat = c.name.toLowerCase().includes("renda") || 
                                       c.name.toLowerCase().includes("salário") || 
                                       c.name.toLowerCase().includes("cashback");
                   return !isIncomeCat;
                 }).map(category => (
                   <TouchableOpacity 
                      key={category.id}
                      onPress={() => setSelectedCategoryFilter(category.name)}
                      style={[styles.chip, selectedCategoryFilter === category.name && styles.chipActive]}
                   >
                     <Feather 
                        name={category.icon as any} 
                        size={14} 
                        color={selectedCategoryFilter === category.name ? colors.background : category.color} 
                     />
                     <Text style={selectedCategoryFilter === category.name ? styles.chipTextActive : styles.chipText}>
                        {category.name}
                     </Text>
                   </TouchableOpacity>
                 ))}
               </ScrollView>

               <View style={styles.chartContainer}>
                 {trends.length > 0 ? (
                   <LineChart
                     data={chartData}
                     color={selectedCategoryFilter === "ALL" ? colors.danger : (categories.find(c => c.name === selectedCategoryFilter)?.color || colors.primary)}
                     thickness={3}
                     dataPointsColor={selectedCategoryFilter === "ALL" ? colors.danger : (categories.find(c => c.name === selectedCategoryFilter)?.color || colors.primary)}
                     textColor={colors.textMain}
                     textFontSize={10}
                     xAxisLabelTextStyle={{ color: colors.textMuted, fontSize: 11, fontWeight: 'bold' }}
                     yAxisTextStyle={{ color: colors.textMuted, fontSize: 10 }}
                     rulesColor={colors.border}
                     yAxisColor="transparent"
                     xAxisColor={colors.border}
                     maxValue={niceMaxExpense} 
                     noOfSections={5} 
                     stepValue={niceMaxExpense / 5} 
                     initialSpacing={20}
                     hideRules
                     isAnimated
                     animationDuration={800}
                   />
                 ) : (
                   <View style={{ alignItems: 'center', paddingVertical: 40 }}>
                     <Feather name="bar-chart-2" size={32} color={colors.textMuted} style={{ opacity: 0.5, marginBottom: 12 }} />
                     <Text style={{ color: colors.textMuted, fontSize: 13 }}>Nenhum dado de tendência disponível.</Text>
                   </View>
                 )}
               </View>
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
                      <TouchableOpacity 
                         key={idx} 
                         style={styles.rankingCard}
                         activeOpacity={0.8}
                         onPress={() => {
                           setSelectedCategoryFilter(expense.categoryName);
                           mainScrollRef.current?.scrollTo({ y: 350, animated: true });
                         }}
                      >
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
                      </TouchableOpacity>
                   ))
                )}
             </View>

          </View>

        ) : activeTab === "CUSTOM" ? (

          <View>
            {!activeReport ? (
              <View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <Text style={styles.sectionTitleText}>Meus Relatórios</Text>
                  <TouchableOpacity onPress={() => setShowBuilderModal(true)} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 }}>
                    <Feather name="plus" size={16} color="#FFF" />
                    <Text style={{ color: '#FFF', fontWeight: 'bold', fontSize: 12, marginLeft: 4 }}>Criar Novo</Text>
                  </TouchableOpacity>
                </View>

                {savedReports.length === 0 ? (
                  <View style={styles.emptyContainerInsights}>
                    <Feather name="layers" size={32} color={colors.textMuted} style={styles.emptyIconInsights} />
                    <Text style={styles.emptyTitleInsights}>Sem relatórios criados</Text>
                    <Text style={styles.emptyTextInsights}>Você ainda não construiu nenhum relatório com múltiplos critérios.</Text>
                  </View>
                ) : (
                  savedReports.map(report => (
                    <TouchableOpacity 
                      key={report.id} 
                      onPress={() => setActiveReport(report)}
                      style={{ backgroundColor: colors.surface, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: colors.textMain, fontWeight: 'bold', fontSize: 16, marginBottom: 4 }}>{report.name}</Text>
                        <Text style={{ color: colors.textMuted, fontSize: 12 }} numberOfLines={1}>
                          {report.filters.type === "EXPENSE" ? "Saídas" : report.filters.type === "INCOME" ? "Entradas" : "Tudo"} 
                          {report.filters.categories && report.filters.categories.length > 0 ? ` • ${report.filters.categories.length} Categorias` : " • Todas Categorias"} 
                          {report.filters.onlyWeekends ? " • Fim de Semana" : ""}
                        </Text>
                      </View>
                      <TouchableOpacity onPress={() => deleteReport(report.id)} style={{ padding: 8 }}>
                        <Feather name="trash-2" size={18} color={colors.danger} />
                      </TouchableOpacity>
                    </TouchableOpacity>
                  ))
                )}
              </View>
            ) : (
              <View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <TouchableOpacity onPress={() => setActiveReport(null)} style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Feather name="arrow-left" size={18} color={colors.primary} />
                    <Text style={{ color: colors.primary, fontWeight: 'bold', marginLeft: 8 }}>Voltar</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    onPress={generateCustomReportPDF} 
                    disabled={isGeneratingPDF}
                    style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: colors.border }}
                  >
                    {isGeneratingPDF ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <>
                        <Feather name="download" size={16} color={colors.textMain} />
                        <Text style={{ color: colors.textMain, fontWeight: 'bold', fontSize: 12, marginLeft: 6 }}>Gerar PDF</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>

                <View style={styles.balanceCard}>
                  <Text style={styles.balanceTitle}>Resultado: {activeReport.name}</Text>
                  <Text style={[styles.balanceValue, { color: reportResults.total >= 0 ? colors.primary : colors.danger }]}>
                    R$ {formatCurrency(reportResults.total)}
                  </Text>
                  <Text style={styles.comparisonText}>{reportResults.transactions.length} transações encontradas</Text>
                </View>

                {reportResults.transactions.length === 0 ? (
                  <View style={styles.emptyContainer}>
                    <Feather name="inbox" size={32} color={colors.textMuted} style={styles.emptyIcon} />
                    <Text style={styles.emptyTitle}>Nenhuma transação</Text>
                    <Text style={styles.emptyText}>Não encontramos dados que atendam a todos os critérios deste relatório.</Text>
                  </View>
                ) : (
                  reportResults.transactions.map((tx) => (
                    <View key={tx.id} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 12 }}>
                      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: tx.type === "INCOME" ? colors.primary + '1A' : colors.danger + '1A', alignItems: 'center', justifyContent: 'center', marginRight: 16 }}>
                        <Feather name={tx.categoryIcon as any || "dollar-sign"} size={20} color={tx.type === "INCOME" ? colors.primary : colors.danger} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: colors.textMain, fontWeight: 'bold', fontSize: 15 }} numberOfLines={1}>{tx.description}</Text>
                        <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>
                          {tx.categoryName} • {new Date(tx.date).toLocaleDateString('pt-BR')}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={{ color: tx.type === "INCOME" ? colors.primary : colors.textMain, fontWeight: 'bold', fontSize: 15 }}>
                          {tx.type === "INCOME" ? "+" : "-"} R$ {formatCurrency(tx.amount)}
                        </Text>
                      </View>
                    </View>
                  ))
                )}
              </View>
            )}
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

      <Modal visible={showBuilderModal} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: insets.bottom + 24 }}>
            
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <Text style={{ fontSize: 20, fontWeight: 'bold', color: colors.textMain }}>Construtor de Relatório</Text>
              <TouchableOpacity onPress={() => setShowBuilderModal(false)}><Feather name="x" size={24} color={colors.textMain} /></TouchableOpacity>
            </View>

            <View style={{ marginBottom: 16 }}>
              <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: 'bold', marginBottom: 8, textTransform: 'uppercase' }}>Nome do Relatório</Text>
              <TextInput 
                value={builderName} onChangeText={setBuilderName}
                placeholder="Ex: Gastos de Fim de Semana" placeholderTextColor={colors.border}
                style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, fontSize: 16, color: colors.textMain }}
              />
            </View>

            <View style={{ marginBottom: 16 }}>
              <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: 'bold', marginBottom: 8, textTransform: 'uppercase' }}>Palavra-chave (Opcional)</Text>
              <TextInput 
                value={builderKeyword} onChangeText={setBuilderKeyword}
                placeholder="Ex: Restaurante, Uber" placeholderTextColor={colors.border}
                style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, fontSize: 16, color: colors.textMain }}
              />
            </View>

            <View style={{ marginBottom: 16 }}>
              <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: 'bold', marginBottom: 8, textTransform: 'uppercase' }}>Tipo de Transação</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity onPress={() => setBuilderType("ALL")} style={[styles.chip, builderType === "ALL" && styles.chipActive]}><Text style={builderType === "ALL" ? styles.chipTextActive : styles.chipText}>Tudo</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => setBuilderType("INCOME")} style={[styles.chip, builderType === "INCOME" && styles.chipActive]}><Text style={builderType === "INCOME" ? styles.chipTextActive : styles.chipText}>Entradas</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => setBuilderType("EXPENSE")} style={[styles.chip, builderType === "EXPENSE" && styles.chipActive]}><Text style={builderType === "EXPENSE" ? styles.chipTextActive : styles.chipText}>Saídas</Text></TouchableOpacity>
              </View>
            </View>

            <View style={{ marginBottom: 24 }}>
              <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: 'bold', marginBottom: 8, textTransform: 'uppercase' }}>Categorias Múltiplas</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexDirection: 'row', paddingBottom: 8 }}>
                
                <TouchableOpacity 
                  onPress={() => toggleBuilderCategory("ALL")} 
                  style={[styles.chip, builderCategories.length === 0 && styles.chipActive]}
                >
                  <Text style={builderCategories.length === 0 ? styles.chipTextActive : styles.chipText}>Todas</Text>
                </TouchableOpacity>

                {categories.filter(c => builderCategories.includes(c.name)).map(cat => (
                  <TouchableOpacity 
                    key={`sel-${cat.id}`} 
                    onPress={() => toggleBuilderCategory(cat.name)} 
                    style={[styles.chip, styles.chipActive, { borderColor: cat.color, backgroundColor: cat.color + '1A' }]}
                  >
                    <Feather name={cat.icon as any} size={14} color={cat.color} style={{ marginRight: 6 }} />
                    <Text style={[styles.chipTextActive, { color: cat.color }]}>{cat.name}</Text>
                  </TouchableOpacity>
                ))}

                {categories.filter(c => !builderCategories.includes(c.name)).map(cat => (
                  <TouchableOpacity 
                    key={`unsel-${cat.id}`} 
                    onPress={() => toggleBuilderCategory(cat.name)} 
                    style={styles.chip}
                  >
                    <Feather name={cat.icon as any} size={14} color={colors.textMuted} style={{ marginRight: 6 }} />
                    <Text style={styles.chipText}>{cat.name}</Text>
                  </TouchableOpacity>
                ))}

              </ScrollView>
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.surface, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 24 }}>
              <View>
                <Text style={{ color: colors.textMain, fontWeight: 'bold', fontSize: 15 }}>Apenas Fins de Semana</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>Filtra apenas Sábado e Domingo</Text>
              </View>
              <Switch value={builderWeekends} onValueChange={setBuilderWeekends} trackColor={{ false: colors.border, true: colors.primary }} />
            </View>

            <TouchableOpacity onPress={saveCustomReport} style={{ backgroundColor: colors.primary, padding: 16, borderRadius: 16, alignItems: 'center' }}>
              <Text style={{ color: '#FFF', fontWeight: 'bold', fontSize: 16 }}>Salvar Relatório</Text>
            </TouchableOpacity>

          </View>
        </View>
      </Modal>

      <CustomAlert
        visible={actionPayload !== null}
        title={actionPayload ? (actionPayload.type === "MARK" ? "Ativar Assinatura" : "Cancelar Assinatura") : "Aguarde"}
        message={actionPayload ? (actionPayload.type === "MARK" 
          ? `Deseja marcar essa despesa como fixa mensal?` 
          : `Deseja parar de monitorizar monitorizar como despesa fixa?`) : ""}
        type="confirm"
        confirmText={isProcessing ? "Processando..." : "Confirmar"}
        onClose={() => setActionPayload(null)}
        onConfirm={executeAction}
      />

    </View>
  );
}