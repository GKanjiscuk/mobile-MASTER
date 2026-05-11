import React, { useState, useCallback, useMemo } from "react";
import { View, Text, ScrollView, ActivityIndicator, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Slider from '@react-native-community/slider';

import { apiFetch } from "@/services/api";
import { useThemeColors } from "../../hooks/use-theme-colors"; 
import { CustomAlert } from "../../components/ui/CustomAlert";

interface Transaction { id: string; amount: number; type: "INCOME" | "EXPENSE"; date: string; categoryId: string | null; categoryName: string | null; categoryIsEssential: boolean; }
interface Category { id: string; name: string; color: string; icon: string; budgetLimit: number | null; }
interface Goal { id: string; title: string; targetAmount: number; currentAmount: number; deadline: string | null; icon: string; color: string; }

const DEFAULT_RULES = { essentials: 50, wants: 30, investments: 20 };

export default function PlanningScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors(); 
  
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [userIncome, setUserIncome] = useState<number>(0);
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
    const income = await SecureStore.getItemAsync("master_user_income");
    if (income) setUserIncome(parseFloat(income));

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
      
      if (txRes.ok) setTransactions(await txRes.json());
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
      essenciais: { spent: gastosEssenciais, limit: userIncome * (budgetRules.essentials / 100) },
      livres: { spent: gastosLivres, limit: userIncome * (budgetRules.wants / 100) },
      investimentos: { spent: totalInvestido, limit: userIncome * (budgetRules.investments / 100) }
    };
  }, [transactions, userIncome, budgetRules]);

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
        className="bg-surface p-5 rounded-[20px] border mb-4 shadow-sm" 
        style={{ borderColor: isOverBudget ? `${colors.danger}40` : colors.border }}
      >
        <View className="flex-row items-center justify-between mb-4">
          <View className="flex-row items-center flex-1">
            <View className="w-10 h-10 rounded-full items-center justify-center mr-3" style={{ backgroundColor: `${barColor}15` }}>
              <Feather name={iconName} size={18} color={barColor} />
            </View>
            <View className="flex-1 pr-2">
              <Text className="text-text-main text-[16px] font-bold" numberOfLines={1}>{title}</Text>
              <Text className="text-text-muted text-[12px] mt-0.5" numberOfLines={1}>{subtitle}</Text>
            </View>
          </View>
          <View className="items-end">
            <Text className={`text-[15px] font-bold ${isOverBudget ? "text-danger" : "text-text-main"}`} style={{ fontVariant: ['tabular-nums'] }}>
              R$ {formatCurrency(current)}
            </Text>
            <Text className="text-text-muted text-[11px] mt-0.5 font-medium">
              {isGoal ? "meta" : "limite"} R$ {formatCurrency(target)}
            </Text>
          </View>
        </View>

        <View className="h-[6px] w-full bg-background border border-border rounded-full overflow-hidden">
          <View className="h-full rounded-full" style={{ width: `${percentage}%`, backgroundColor: barColor }} />
        </View>

        {isOverBudget && (
          <Text className="text-danger text-[11px] font-bold mt-3">Limite ultrapassado neste mês.</Text>
        )}
      </TouchableOpacity>
    );
  };

  const totalTempPercentage = tempRules.essentials + tempRules.wants + tempRules.investments;

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView contentContainerClassName="px-6 pt-8 pb-40" showsVerticalScrollIndicator={false}>
          
          {userIncome === 0 && (
            <View className="bg-[#FF9F0A]/10 border border-[#FF9F0A]/20 p-4 rounded-2xl mb-6 shadow-sm">
               <Text className="text-[#FF9F0A] text-[12px] font-bold text-center">
                 Defina a sua renda no perfil para ativar os cálculos automáticos.
               </Text>
            </View>
          )}

          <View className="flex-row justify-between items-end mb-6">
            <View>
              <Text className="text-text-main text-[24px] font-extrabold tracking-tight">Orçamentos</Text>
              <Text className="text-text-muted text-[13px] mt-1 font-medium">Gerencie e consulte seus orçamentos.</Text>
            </View>
            <View className="flex-row">
              {individualBudgets.length > 0 && !isEditingRules && (
                <TouchableOpacity onPress={() => setShowAllBudgets(!showAllBudgets)} className="flex-row items-center py-1 pl-2 mr-3">
                  <Text className="text-primary text-[13px] font-bold mr-1">{showAllBudgets ? "Ocultar" : "Ver todos"}</Text>
                  <Feather name={showAllBudgets ? "chevron-up" : "chevron-right"} size={16} color={colors.primary} />
                </TouchableOpacity>
              )}
              <TouchableOpacity 
                onPress={() => isEditingRules ? saveBudgetRules() : setIsEditingRules(true)} 
                className={`flex-row items-center justify-center w-10 h-10 rounded-full border ${isEditingRules ? 'bg-primary border-primary' : 'bg-surface border-border'}`}
              >
                <Feather name={isEditingRules ? "check" : "sliders"} size={16} color={isEditingRules ? '#FFF' : colors.primary} />
              </TouchableOpacity>
            </View>
          </View>

          {isEditingRules ? (
            <View className="bg-surface border border-border rounded-[24px] p-6 mb-6 shadow-sm">
              <View className="flex-row justify-between items-center mb-6 border-b border-border pb-4">
                <Text className="text-text-main font-bold text-[16px]">Ajustar Limites</Text>
                <Text className={`font-bold text-[14px] ${totalTempPercentage > 100 ? 'text-danger' : totalTempPercentage === 100 ? 'text-success' : 'text-text-muted'}`}>
                  {totalTempPercentage}% alocado
                </Text>
              </View>

              {/* Slider Essenciais */}
              <View className="mb-6">
                <View className="flex-row justify-between items-center mb-2">
                  <View className="flex-row items-center">
                    <Feather name="shield" size={16} color={colors.primary} className="mr-2" />
                    <Text className="text-text-main font-bold ml-2">Necessidades</Text>
                  </View>
                  <Text className="text-primary font-bold">{tempRules.essentials}%</Text>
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
                <Text className="text-text-muted text-[11px] text-right mt-1">
                  Equivale a R$ {formatCurrency(userIncome * (tempRules.essentials / 100))}
                </Text>
              </View>

              {/* Slider Livres */}
              <View className="mb-6">
                <View className="flex-row justify-between items-center mb-2">
                  <View className="flex-row items-center">
                    <Feather name="star" size={16} color="#BF5AF2" className="mr-2" />
                    <Text className="text-text-main font-bold ml-2">Desejos</Text>
                  </View>
                  <Text style={{ color: "#BF5AF2", fontWeight: "bold" }}>{tempRules.wants}%</Text>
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
                <Text className="text-text-muted text-[11px] text-right mt-1">
                  Equivale a R$ {formatCurrency(userIncome * (tempRules.wants / 100))}
                </Text>
              </View>

              {/* Slider Investimentos */}
              <View className="mb-2">
                <View className="flex-row justify-between items-center mb-2">
                  <View className="flex-row items-center">
                    <Feather name="trending-up" size={16} color="#0A84FF" className="mr-2" />
                    <Text className="text-text-main font-bold ml-2">Investimentos</Text>
                  </View>
                  <Text style={{ color: "#0A84FF", fontWeight: "bold" }}>{tempRules.investments}%</Text>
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
                <Text className="text-text-muted text-[11px] text-right mt-1">
                  Equivale a R$ {formatCurrency(userIncome * (tempRules.investments / 100))}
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
            <View className="mt-2 mb-2">
              <Text className="text-text-muted text-[11px] font-bold uppercase tracking-wider mb-3 ml-1">Limites por Categoria</Text>
              {individualBudgets.map(budget => (
                <ProgressCard key={budget.id} title={budget.title} subtitle="Limite personalizado" current={budget.spent} target={budget.limit} color={budget.color} iconName={budget.iconName} />
              ))}
            </View>
          )}

          <View className="h-[1px] w-full bg-border my-8" />

          {/* SESSÃO DE METAS */}
          <View className="flex-row justify-between items-end mb-6">
            <View>
              <Text className="text-text-main text-[24px] font-extrabold tracking-tight">Metas</Text>
              <Text className="text-text-muted text-[13px] mt-1 font-medium">Os seus sonhos e objetivos</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/new-goal')} className="flex-row items-center py-1 pl-2">
              <Text className="text-primary text-[13px] font-bold mr-1">Nova</Text>
              <Feather name="plus" size={16} color={colors.primary} />
            </TouchableOpacity>
          </View>

          {goals.length === 0 ? (
            <TouchableOpacity 
              onPress={() => router.push('/new-goal')}
              className="bg-surface border border-dashed border-border rounded-[20px] p-6 items-center justify-center shadow-sm"
            >
              <View className="w-12 h-12 bg-primary/10 rounded-full items-center justify-center mb-3">
                <Feather name="target" size={20} color={colors.primary} />
              </View>
              <Text className="text-text-main font-bold text-[14px]">Nenhuma meta definida</Text>
              <Text className="text-text-muted text-[12px] mt-1 text-center">Clique aqui para criar o seu primeiro objetivo financeiro.</Text>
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