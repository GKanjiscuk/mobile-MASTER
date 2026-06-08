import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { apiFetch } from "@/services/api";
import { CustomAlert } from "../../components/ui/CustomAlert";
import { useThemeColors } from "../../hooks/use-theme-colors";
import { getStyles } from "../../styles/goals.styles"; // ✅ CSS EXTERNO IMPORTADO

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
  const styles = useMemo(() => getStyles(colors), [colors]); // ✅ ESTILOS APLICADOS
  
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
    <View style={[styles.container, { paddingTop: insets.top }]}>
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          {/* ✅ CORRIGIDO: Usar a cor dinâmica para ficar visível no modo escuro */}
          <Feather name="chevron-left" size={20} color={colors.textMain} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Minhas Metas</Text>
        <TouchableOpacity onPress={() => router.push("/new-goal")} style={styles.addButton}>
          <Feather name="plus" size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        <View style={styles.globalCard}>
          <Text style={styles.globalSubtitle}>
            Total Guardado
          </Text>
          <Text style={styles.globalAmount}>
            R$ {formatCurrency(totalCurrent)}
          </Text>
          <Text style={styles.globalTarget}>
            de R$ {formatCurrency(totalTarget)}
          </Text>

          <View style={styles.globalProgressTrack}>
            <View style={[styles.globalProgressFill, { width: `${Math.min(globalProgress, 100)}%` }]} />
          </View>
          <Text style={styles.globalProgressText}>
            {globalProgress.toFixed(1)}% concluído
          </Text>
        </View>

        <Text style={styles.sectionTitle}>
          Objetivos Ativos
        </Text>

        {isLoading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 20 }} />
        ) : goals.length === 0 ? (
          <View style={styles.emptyContainer}>
             <Text style={styles.emptyText}>Você ainda não tem nenhuma meta.{'\n'}Clique no + para criar a primeira!</Text>
          </View>
        ) : (
          <View style={styles.goalsList}>
            {goals.map((goal) => {
              const progress = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
              const isCompleted = progress >= 100;

              return (
                <TouchableOpacity 
                  key={goal.id} 
                  activeOpacity={0.7}
                  onLongPress={() => setGoalToDelete(goal)} 
                  delayLongPress={500}
                  style={styles.goalCard}
                >
                  <View style={styles.goalHeader}>
                    <View style={styles.goalHeaderLeft}>
                      <View style={[styles.goalIconWrapper, { backgroundColor: `${goal.color}15` }]}>
                        <Feather name={goal.icon as any} size={22} color={goal.color} />
                      </View>
                      <View style={styles.goalTextWrapper}>
                        <Text style={styles.goalTitle} numberOfLines={1}>
                          {goal.title}
                        </Text>
                        <Text style={styles.goalSubtitle}>
                          {goal.deadline ? `Meta para ${goal.deadline}` : 'Sem prazo definido'}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.goalHeaderRight}>
                      <Text style={styles.goalCurrentAmount}>R$ {formatCurrency(goal.currentAmount)}</Text>
                      <Text style={styles.goalTargetAmount}>R$ {formatCurrency(goal.targetAmount)}</Text>
                    </View>
                  </View>

                  <View style={styles.goalProgressTrack}>
                    <View 
                      style={[styles.goalProgressFill, { width: `${Math.min(progress, 100)}%`, backgroundColor: isCompleted ? colors.primary : goal.color }]} 
                    />
                  </View>
                  
                  {isCompleted && (
                    <View style={styles.goalCompletedRow}>
                      <Feather name="check-circle" size={14} color={colors.primary} />
                      <Text style={styles.goalCompletedText}>Meta Alcançada!</Text>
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