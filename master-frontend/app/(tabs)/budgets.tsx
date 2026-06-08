import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Slider from '@react-native-community/slider';
import { router, useFocusEffect } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { apiFetch } from "@/services/api";
import { CustomAlert } from "../../components/ui/CustomAlert";
import { useThemeColors } from "../../hooks/use-theme-colors";
import { getStyles } from "../../styles/budgets.styles"; // ✅ CSS EXTERNO IMPORTADO

interface Transaction { id: string; amount: number; type: "INCOME" | "EXPENSE"; date: string; categoryId: string | null; categoryName: string | null; categoryIsEssential: boolean; }
interface Category { id: string; name: string; color: string; icon: string; budgetLimit: number | null; }
interface Goal { id: string; title: string; targetAmount: number; currentAmount: number; deadline: string | null; icon: string; color: string; }

const DEFAULT_RULES = { essentials: 50, wants: 30, investments: 20 };

export default function BudgetsScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors(); 
  const styles = useMemo(() => getStyles(colors), [colors]); // ✅ ESTILOS APLICADOS
  
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  
  const [baseIncome, setBaseIncome] = useState<number>(0); 
  const [showAllBudgets, setShowAllBudgets] = useState(false);

  const [goalToDelete, setGoalToDelete] = useState<Goal | null>(null);
  const [isDeletingGoal, setIsDeletingGoal] = useState(false);

  const [budgetRules, setBudgetRules] = useState(DEFAULT_RULES);
  const [isEditingRules, setIsEditingRules] = useState(false);
  const [tempRules, setTempRules] = useState(DEFAULT_RULES);

  useFocusEffect(
    useCallback(() => {
      loadUserData();
      fetchData();
    }, [])
  );

  const loadUserData = async () => {
    const savedRules = await AsyncStorage.getItem("master_budget_rules");
    if (savedRules) {
      const parsed = JSON.parse(savedRules);
      setBudgetRules(parsed);
      setTempRules(parsed);
    }
  };

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [txRes, catRes, goalsRes] = await Promise.all([
        apiFetch("/transactions", { method: "GET" }),
        apiFetch("/categories", { method: "GET" }),
        apiFetch("/goals", { method: "GET" })
      ]);
      
      if (txRes.ok) {
        const txs = await txRes.json();
        setTransactions(txs);

        const currentDate = new Date();
        let currentMonthIncome = 0;
        
        txs.forEach((tx: Transaction) => {
          const txDate = new Date(tx.date);
          if (tx.type === "INCOME" && txDate.getMonth() === currentDate.getMonth() && txDate.getFullYear() === currentDate.getFullYear()) {
            currentMonthIncome += tx.amount;
          }
        });

        if (currentMonthIncome === 0) {
            const profileIncome = await SecureStore.getItemAsync("master_user_income");
            if (profileIncome) setBaseIncome(parseFloat(profileIncome));
        } else {
            setBaseIncome(currentMonthIncome);
        }
      }
      
      if (catRes.ok) setCategories(await catRes.json());
      if (goalsRes.ok) setGoals(await goalsRes.json());
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const executeDeleteGoal = async () => {
    if (!goalToDelete) return;
    try {
      setIsDeletingGoal(true);
      await apiFetch(`/goals/${goalToDelete.id}`, { method: "DELETE" });
      await fetchData(); 
    } catch (error) {
      console.error(error);
    } finally {
      setIsDeletingGoal(false);
      setGoalToDelete(null);
    }
  };

  const saveBudgetRules = async () => {
    setBudgetRules(tempRules);
    await AsyncStorage.setItem("master_budget_rules", JSON.stringify(tempRules));
    setIsEditingRules(false);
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
      essenciais: { spent: gastosEssenciais, limit: baseIncome * (budgetRules.essentials / 100) },
      livres: { spent: gastosLivres, limit: baseIncome * (budgetRules.wants / 100) },
      investimentos: { spent: totalInvestido, limit: baseIncome * (budgetRules.investments / 100) }
    };
  }, [transactions, baseIncome, budgetRules]);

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

  const formatCurrency = (value: number) => value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // ✅ COMPONENTE INTERNO USANDO O STYLESHEET
  const ProgressCard = ({ title, subtitle, current, target, color, iconName, isGoal = false, onLongPress = undefined }: any) => {
    const percentage = target > 0 ? Math.min((current / target) * 100, 100) : 0;
    const isOverBudget = !isGoal && target > 0 && current > target;
    const isGoalCompleted = isGoal && percentage >= 100;
    
    const barColor = isOverBudget ? colors.danger : (isGoalCompleted ? colors.success || '#34C759' : color);

    return (
      <TouchableOpacity 
        activeOpacity={onLongPress ? 0.7 : 1}
        onLongPress={onLongPress}
        delayLongPress={500}
        style={[styles.pcContainer, { borderColor: isOverBudget ? `${colors.danger}40` : colors.border }]}
      >
        <View style={styles.pcHeader}>
          <View style={styles.pcLeft}>
            <View style={[styles.pcIconWrapper, { backgroundColor: `${barColor}15` }]}>
              <Feather name={iconName} size={18} color={barColor} />
            </View>
            <View style={styles.pcTextWrapper}>
              <Text style={styles.pcTitle} numberOfLines={1}>{title}</Text>
              <Text style={styles.pcSubtitle} numberOfLines={1}>{subtitle}</Text>
            </View>
          </View>
          <View style={styles.pcRight}>
            <Text style={[styles.pcAmount, isOverBudget ? styles.textDanger : styles.textMain]}>
              R$ {formatCurrency(current)}
            </Text>
            <Text style={styles.pcTarget}>
              {isGoal ? "meta" : "limite"} R$ {formatCurrency(target)}
            </Text>
          </View>
        </View>

        <View style={styles.pbTrack}>
          <View style={[styles.pbFill, { width: `${percentage}%`, backgroundColor: barColor }]} />
        </View>

        {isOverBudget && (
          <Text style={styles.pcOverBudgetWarn}>Limite ultrapassado neste mês.</Text>
        )}
      </TouchableOpacity>
    );
  };

  const totalTempPercentage = tempRules.essentials + tempRules.wants + tempRules.investments;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          {baseIncome === 0 && !isEditingRules && (
            <View style={styles.warningBox}>
               <Text style={styles.warningText}>
                 Nenhuma entrada registrada este mês. Edite o orçamento para definir um valor base.
               </Text>
            </View>
          )}

          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Orçamentos</Text>
              <Text style={styles.sectionSubtitle}>Gerencie e consulte seus orçamentos.</Text>
            </View>
            <View style={styles.headerActions}>
              {individualBudgets.length > 0 && !isEditingRules && (
                <TouchableOpacity onPress={() => setShowAllBudgets(!showAllBudgets)} style={styles.textButton}>
                  <Text style={styles.textButtonLabel}>{showAllBudgets ? "Ocultar" : "Ver todos"}</Text>
                  <Feather name={showAllBudgets ? "chevron-up" : "chevron-right"} size={16} color={colors.primary} />
                </TouchableOpacity>
              )}
              <TouchableOpacity 
                onPress={() => isEditingRules ? saveBudgetRules() : setIsEditingRules(true)} 
                style={[styles.iconButton, isEditingRules ? styles.iconButtonActive : styles.iconButtonInactive]}
              >
                <Feather name={isEditingRules ? "check" : "sliders"} size={16} color={isEditingRules ? '#FFF' : colors.primary} />
              </TouchableOpacity>
            </View>
          </View>

          {isEditingRules ? (
            <View style={styles.editCard}>
              <View style={styles.editHeader}>
                <Text style={styles.editTitle}>Ajustar Limites</Text>
                <Text style={[styles.editAllocationText, totalTempPercentage > 100 ? styles.textDanger : totalTempPercentage === 100 ? styles.textSuccess : styles.textMuted]}>
                  {totalTempPercentage}% alocado
                </Text>
              </View>

              <View style={styles.baseIncomeBox}>
                <Text style={styles.baseIncomeLabel}>Base de Cálculo (R$)</Text>
                <View style={styles.baseIncomeInputRow}>
                    <Feather name="dollar-sign" size={16} color={colors.primary} />
                    <TextInput 
                      value={baseIncome.toString()}
                      onChangeText={(txt) => setBaseIncome(Number(txt.replace(/\D/g, '')))}
                      keyboardType="numeric"
                      style={styles.baseIncomeInput}
                    />
                </View>
                <Text style={styles.baseIncomeHint}>
                  Calculado automaticamente a partir das suas receitas do mês, mas é possível editar livremente.
                </Text>
              </View>

              <View style={styles.sliderGroup}>
                <View style={styles.sliderHeader}>
                  <View style={styles.sliderLabelRow}>
                    <Feather name="shield" size={16} color={colors.primary} />
                    <Text style={styles.sliderLabelText}>Necessidades</Text>
                  </View>
                  <Text style={[styles.sliderValueText, { color: colors.primary }]}>{tempRules.essentials}%</Text>
                </View>
                <Slider
                  style={{ width: "100%", height: 40 }}
                  minimumValue={0} maximumValue={100} step={5}
                  value={tempRules.essentials}
                  onValueChange={(val) => setTempRules({ ...tempRules, essentials: val })}
                  minimumTrackTintColor={colors.primary}
                  maximumTrackTintColor={colors.border}
                  thumbTintColor={colors.primary}
                />
                <Text style={styles.sliderHint}>
                  Equivale a R$ {formatCurrency(baseIncome * (tempRules.essentials / 100))}
                </Text>
              </View>

              <View style={styles.sliderGroup}>
                <View style={styles.sliderHeader}>
                  <View style={styles.sliderLabelRow}>
                    <Feather name="star" size={16} color="#BF5AF2" />
                    <Text style={styles.sliderLabelText}>Desejos</Text>
                  </View>
                  <Text style={[styles.sliderValueText, { color: '#BF5AF2' }]}>{tempRules.wants}%</Text>
                </View>
                <Slider
                  style={{ width: "100%", height: 40 }}
                  minimumValue={0} maximumValue={100} step={5}
                  value={tempRules.wants}
                  onValueChange={(val) => setTempRules({ ...tempRules, wants: val })}
                  minimumTrackTintColor="#BF5AF2"
                  maximumTrackTintColor={colors.border}
                  thumbTintColor="#BF5AF2"
                />
                <Text style={styles.sliderHint}>
                  Equivale a R$ {formatCurrency(baseIncome * (tempRules.wants / 100))}
                </Text>
              </View>

              <View style={[styles.sliderGroup, { marginBottom: 0 }]}>
                <View style={styles.sliderHeader}>
                  <View style={styles.sliderLabelRow}>
                    <Feather name="trending-up" size={16} color="#0A84FF" />
                    <Text style={styles.sliderLabelText}>Investimentos</Text>
                  </View>
                  <Text style={[styles.sliderValueText, { color: '#0A84FF' }]}>{tempRules.investments}%</Text>
                </View>
                <Slider
                  style={{ width: "100%", height: 40 }}
                  minimumValue={0} maximumValue={100} step={5}
                  value={tempRules.investments}
                  onValueChange={(val) => setTempRules({ ...tempRules, investments: val })}
                  minimumTrackTintColor="#0A84FF"
                  maximumTrackTintColor={colors.border}
                  thumbTintColor="#0A84FF"
                />
                <Text style={styles.sliderHint}>
                  Equivale a R$ {formatCurrency(baseIncome * (tempRules.investments / 100))}
                </Text>
              </View>
            </View>
          ) : (
            <>
              <ProgressCard title="Necessidades" subtitle="Contas fixas e essenciais" current={budgetData.essenciais.spent} target={budgetData.essenciais.limit} color={colors.primary} iconName="shield" />
              <ProgressCard title="Desejos Pessoais" subtitle="Lazer e estilo de vida" current={budgetData.livres.spent} target={budgetData.livres.limit} color="#BF5AF2" iconName="star" />
              <ProgressCard title="Investimentos" subtitle="Futuro e reservas" current={budgetData.investimentos.spent} target={budgetData.investimentos.limit} color="#0A84FF" iconName="trending-up" />
            </>
          )}

          {showAllBudgets && individualBudgets.length > 0 && !isEditingRules && (
            <View style={{ marginTop: 8, marginBottom: 8 }}>
              <Text style={styles.categoryLimitsLabel}>Limites por Categoria</Text>
              {individualBudgets.map(budget => (
                <ProgressCard key={budget.id} title={budget.title} subtitle="Limite personalizado" current={budget.spent} target={budget.limit} color={budget.color} iconName={budget.iconName} />
              ))}
            </View>
          )}

          <View style={styles.separator} />

          {/* SESSÃO DE METAS */}
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Metas</Text>
              <Text style={styles.sectionSubtitle}>Os seus sonhos e objetivos</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/new-goal')} style={styles.textButton}>
              <Text style={styles.textButtonLabel}>Nova</Text>
              <Feather name="plus" size={16} color={colors.primary} />
            </TouchableOpacity>
          </View>

          {goals.length === 0 ? (
            <TouchableOpacity onPress={() => router.push('/new-goal')} style={styles.emptyGoalsCard}>
              <View style={styles.emptyGoalsIconBox}>
                <Feather name="target" size={20} color={colors.primary} />
              </View>
              <Text style={styles.emptyGoalsTitle}>Nenhuma meta definida</Text>
              <Text style={styles.emptyGoalsDesc}>Clique aqui para criar o seu primeiro objetivo financeiro.</Text>
            </TouchableOpacity>
          ) : (
            goals.map((goal) => (
              <ProgressCard 
                key={goal.id} 
                title={goal.title} 
                subtitle={goal.deadline ? `Para ${goal.deadline}` : 'Sem prazo'} 
                current={goal.currentAmount} 
                target={goal.targetAmount} 
                color={goal.color} 
                iconName={goal.icon} 
                isGoal={true}
                onLongPress={() => setGoalToDelete(goal)}
              />
            ))
          )}

        </ScrollView>
      )}

      <CustomAlert 
        visible={!!goalToDelete} 
        title="Excluir Meta" 
        message={`Deseja remover o objetivo "${goalToDelete?.title}"?`} 
        type="confirm" 
        confirmText={isDeletingGoal ? "Apagando..." : "Excluir"} 
        onClose={() => setGoalToDelete(null)} 
        onConfirm={executeDeleteGoal} 
      />

    </View>
  );
}