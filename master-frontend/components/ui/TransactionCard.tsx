import React, { useMemo } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useThemeColors } from "../../hooks/use-theme-colors";

export interface Transaction {
  id: string; description: string; amount: number; type: "INCOME" | "EXPENSE"; categoryName: string; categoryIcon: string; categoryColor: string; date: string; originalCurrency?: string; originalAmount?: number; categoryId?: string; categoryIsEssential?: boolean; splitWithCount?: number; isRecurring?: boolean;
}

interface TransactionCardProps {
  item: Transaction; isBalanceVisible: boolean; onLongPress?: () => void; onPress?: () => void; 
}

export function TransactionCard({ item, isBalanceVisible, onLongPress, onPress }: TransactionCardProps) {
  const colors = useThemeColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const isIncome = item.type === "INCOME";

  const formatCurrency = (value: number) => value.toFixed(2).replace(".", ",");
  const formattedDate = new Date(item.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });

  const iconColor = item.categoryColor || colors.textMuted;
  const iconName = item.categoryIcon || (isIncome ? "arrow-up-circle" : "arrow-down-circle");

  return (
    <TouchableOpacity onPress={onPress} onLongPress={onLongPress} delayLongPress={500} activeOpacity={0.7} style={styles.card}>
      <View style={styles.leftSection}>
        <View style={[styles.iconWrapper, { backgroundColor: `${iconColor}15`, borderColor: `${iconColor}30` }]}>
          <Feather name={iconName as any} size={20} color={iconColor} />
        </View>
        <View style={styles.textWrapper}>
          <Text style={styles.title} numberOfLines={1}>{item.description}</Text>
          <View style={styles.subtitleRow}>
            <Text style={styles.categoryText}>{item.categoryName || (isIncome ? "Receita" : "Despesa")}</Text>
            <View style={styles.dot} />
            <Text style={styles.dateText}>{formattedDate}</Text>
            {item.isRecurring && (
              <View style={styles.recurringBadge}>
                <Feather name="refresh-cw" size={10} color={colors.primary} />
                <Text style={styles.recurringText}>Fixo</Text>
              </View>
            )}
          </View>
        </View>
      </View>
      <View style={styles.rightSection}>
        <Text style={[styles.amountText, { color: isIncome ? colors.primary : colors.danger }]}>
          {isIncome ? "+ " : "- "}R$ {isBalanceVisible ? formatCurrency(item.amount) : "••••"}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: colors.surface, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: colors.border, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 2 },
  leftSection: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  iconWrapper: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginRight: 16, borderWidth: 1 },
  textWrapper: { flex: 1, paddingRight: 8 },
  title: { color: colors.textMain, fontSize: 15, fontWeight: 'bold' },
  subtitleRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  categoryText: { color: colors.textMuted, fontSize: 12, textTransform: 'capitalize' },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.textMuted, marginHorizontal: 8 },
  dateText: { color: colors.textMuted, fontSize: 12 },
  recurringBadge: { flexDirection: 'row', alignItems: 'center', marginLeft: 8, backgroundColor: colors.primary + '1A', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  recurringText: { color: colors.primary, fontSize: 9, fontWeight: 'bold', marginLeft: 4, textTransform: 'uppercase' },
  rightSection: { alignItems: 'flex-end', paddingLeft: 8 },
  amountText: { fontSize: 16, fontWeight: 'bold' },
});