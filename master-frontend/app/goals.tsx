import React, { useState, useCallback } from "react";
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";

import { useThemeColors } from "../hooks/use-theme-colors";
import { CustomAlert } from "../components/ui/CustomAlert";
import { apiFetch } from "@/services/api";

interface Goal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string | null;
  icon: string;
  color: string;
}

export default function GoalsScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  
  const [goals, setGoals] = useState<Goal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  
  const [goalToDelete, setGoalToDelete] = useState<Goal | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  
  useFocusEffect(
    useCallback(() => {
      fetchGoals();
    }, [])
  );

  const fetchGoals = async () => {
    try {
      setIsLoading(true);
      const response = await apiFetch("/goals", { method: "GET" });
      if (!response.ok) throw new Error("Falha ao buscar metas");
      const data = await response.json();
      setGoals(data);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const executeDeleteGoal = async () => {
    if (!goalToDelete) return;
    try {
      setIsDeleting(true);
      await apiFetch(`/goals/${goalToDelete.id}`, { method: "DELETE" });
      await fetchGoals(); 
    } catch (error) {
      console.error(error);
    } finally {
      setIsDeleting(false);
      setGoalToDelete(null);
    }
  };

  const totalTarget = goals.reduce((acc, goal) => acc + goal.targetAmount, 0);
  const totalCurrent = goals.reduce((acc, goal) => acc + goal.currentAmount, 0);
  const globalProgress = totalTarget > 0 ? (totalCurrent / totalTarget) * 100 : 0;

  const formatCurrency = (value: number) => value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      
      <View className="flex-row items-center justify-between px-6 py-4">
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 bg-surface border border-border rounded-full items-center justify-center shadow-sm">
          <Feather name="chevron-left" size={20} color='black' />
        </TouchableOpacity>
        <Text className="text-text-main text-[18px] font-bold">Minhas Metas</Text>
        <TouchableOpacity onPress={() => router.push("/new-goal")} className="w-10 h-10 bg-primary/10 rounded-full items-center justify-center">
          <Feather name="plus" size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerClassName="px-6 pb-24" showsVerticalScrollIndicator={false}>
        
        <View className="bg-surface border border-border rounded-[24px] p-6 mt-4 mb-8 shadow-sm">
          <Text className="text-text-muted text-[12px] font-bold tracking-[1.5px] mb-2 uppercase text-center">
            Total Guardado
          </Text>
          <Text className="text-primary text-[36px] font-extrabold text-center tracking-tight mb-1">
            R$ {formatCurrency(totalCurrent)}
          </Text>
          <Text className="text-text-muted text-[14px] text-center font-medium mb-6">
            de R$ {formatCurrency(totalTarget)}
          </Text>

          <View className="h-3 w-full bg-background border border-border rounded-full overflow-hidden mb-2">
            <View className="h-full bg-primary rounded-full" style={{ width: `${Math.min(globalProgress, 100)}%` }} />
          </View>
          <Text className="text-text-muted text-[12px] font-bold text-right">
            {globalProgress.toFixed(1)}% concluído
          </Text>
        </View>

        <Text className="text-text-main text-[20px] font-bold tracking-tight mb-4">
          Objetivos Ativos
        </Text>

        {isLoading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 20 }} />
        ) : goals.length === 0 ? (
          <View className="items-center justify-center py-10">
             <Text className="text-text-muted font-medium text-center">Você ainda não tem nenhuma meta.{'\n'}Clique no + para criar a primeira!</Text>
          </View>
        ) : (
          <View className="gap-4">
            {goals.map((goal) => {
              const progress = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
              const isCompleted = progress >= 100;

              return (
                <TouchableOpacity 
                  key={goal.id} 
                  activeOpacity={0.7}
                  onLongPress={() => setGoalToDelete(goal)} 
                  delayLongPress={500}
                  className="bg-surface border border-border rounded-[20px] p-5 shadow-sm"
                >
                  <View className="flex-row items-center justify-between mb-4">
                    <View className="flex-row items-center flex-1">
                      <View className="w-12 h-12 rounded-2xl items-center justify-center mr-4" style={{ backgroundColor: `${goal.color}15` }}>
                        <Feather name={goal.icon as any} size={22} color={goal.color} />
                      </View>
                      <View className="flex-1 pr-2">
                        <Text className="text-text-main text-[16px] font-bold" numberOfLines={1}>
                          {goal.title}
                        </Text>
                        <Text className="text-text-muted text-[12px] mt-0.5">
                          {goal.deadline ? `Meta para ${goal.deadline}` : 'Sem prazo definido'}
                        </Text>
                      </View>
                    </View>
                    <View className="items-end">
                      <Text className="text-text-main text-[14px] font-bold">R$ {formatCurrency(goal.currentAmount)}</Text>
                      <Text className="text-text-muted text-[11px]">R$ {formatCurrency(goal.targetAmount)}</Text>
                    </View>
                  </View>

                  <View className="h-2 w-full bg-background border border-border rounded-full overflow-hidden">
                    <View 
                      className="h-full rounded-full" 
                      style={{ width: `${Math.min(progress, 100)}%`, backgroundColor: isCompleted ? colors.primary : goal.color }} 
                    />
                  </View>
                  
                  {isCompleted && (
                    <View className="flex-row items-center mt-3 justify-end">
                      <Feather name="check-circle" size={14} color={colors.primary} />
                      <Text className="text-primary text-[11px] font-bold ml-1">Meta Alcançada!</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      <CustomAlert 
        visible={!!goalToDelete} 
        title="Excluir Meta" 
        message={`Tem a certeza que deseja remover o objetivo "${goalToDelete?.title}"?`} 
        type="confirm" 
        confirmText={isDeleting ? "Apagando..." : "Excluir"} 
        onClose={() => setGoalToDelete(null)} 
        onConfirm={executeDeleteGoal} 
      />

    </View>
  );
}