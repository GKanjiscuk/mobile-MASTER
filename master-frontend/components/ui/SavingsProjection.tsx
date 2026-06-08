import React, { useMemo } from 'react';
import { View, Text, ScrollView, Dimensions, StyleSheet } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import { useThemeColors } from '../../hooks/use-theme-colors';
import { Feather } from '@expo/vector-icons';

interface Props { currentBalance: number; monthlySavings: number; historyMonthsCount?: number; }

export function SavingsProjection({ currentBalance, monthlySavings, historyMonthsCount }: Props) {
  const colors = useThemeColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const safeMonths = (historyMonthsCount && historyMonthsCount > 0) ? historyMonthsCount : 1;

  const spacing = 45;
  const initialSpacing = 20;

  const projectionData = useMemo(() => {
    const data = [];
    const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const startMonth = new Date().getMonth();
    for (let i = 0; i <= 11; i++) {
      const projectedValue = currentBalance + (monthlySavings * i);
      data.push({
        value: projectedValue > 0 ? projectedValue : 0,
        label: months[(startMonth + i) % 12],
        labelTextStyle: { color: colors.textMuted, fontSize: 10 },
      });
    }
    return data;
  }, [currentBalance, monthlySavings, colors.textMuted]);

  const dynamicWidth = (projectionData.length * spacing) + initialSpacing;
  const totalInOneYear = currentBalance + (monthlySavings * 12);
  const isPositive = currentBalance >= 0;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Projeção de Economia</Text>
          <Text style={styles.subtitle}>Arraste para o lado para ver o futuro</Text>
        </View>
        <View style={styles.iconBox}>
          <Feather name="trending-up" size={18} color={colors.primary} />
        </View>
      </View>

      <View style={styles.chartContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} nestedScrollEnabled={true} contentContainerStyle={{ paddingRight: 20 }}>
          <LineChart
            data={projectionData} height={180} width={dynamicWidth} initialSpacing={initialSpacing} spacing={spacing} color={colors.primary} thickness={3} hideRules hideYAxisText yAxisColor="transparent" xAxisColor={colors.border} noOfSections={3} areaChart startFillColor={colors.primary} endFillColor="transparent" startOpacity={0.2} endOpacity={0} dataPointsColor={colors.primary} focusEnabled showValuesAsDataPointsText={false}
            pointerConfig={{ pointerStripColor: colors.primary, pointerStripWidth: 2, pointerColor: colors.primary, radius: 4, pointerLabelHeight: 34, shiftPointerLabelX: -40,
              pointerLabelComponent: (items: any) => {
                if (!items || !items[0]) return null;
                return (
                  <View style={{ width: 120, alignItems: 'center', justifyContent: 'center', zIndex: 999 }}>
                    <View style={styles.tooltipBox}>
                      <Text style={styles.tooltipText}>R$ {items[0].value.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}</Text>
                    </View>
                  </View>
                );
              },
            }}
          />
        </ScrollView>
      </View>

      <View style={styles.footerSection}>
        <Text style={styles.footerDesc}>
          {isPositive ? (
            <>Você poupou <Text style={styles.textSuccess}>R$ {currentBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</Text> da sua renda nos últimos {safeMonths} {safeMonths === 1 ? 'mês' : 'meses'}.</>
          ) : (
            <>Seus gastos ultrapassaram sua renda em <Text style={styles.textDanger}>R$ {Math.abs(currentBalance).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</Text> nos últimos {safeMonths} {safeMonths === 1 ? 'mês' : 'meses'}.</>
          )} Continuando com esse padrão, essa é a projeção:
        </Text>
        
        <View style={styles.footerBottomRow}>
          <View>
            <Text style={styles.estimateLabel}>Patrimônio Estimado (em 1 ano)</Text>
            <Text style={styles.estimateValue}>R$ {totalInOneYear.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</Text>
          </View>
          <View style={styles.badgeBox}>
            <Text style={styles.badgeText}>ESTIMATIVA</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 24, padding: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 2 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  title: { color: colors.textMain, fontSize: 16, fontWeight: 'bold' },
  subtitle: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  iconBox: { backgroundColor: colors.primary + '1A', padding: 8, borderRadius: 20 },
  chartContainer: { marginBottom: 24 },
  tooltipBox: { backgroundColor: colors.textMain, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 3.84, elevation: 5 },
  tooltipText: { color: colors.surface, fontSize: 11, fontWeight: 'bold' },
  footerSection: { borderTopWidth: 1, borderColor: colors.border, paddingTop: 20 },
  footerDesc: { color: colors.textMuted, fontSize: 13, lineHeight: 20, marginBottom: 16 },
  textSuccess: { fontWeight: 'bold', color: colors.success || '#34C759' },
  textDanger: { fontWeight: 'bold', color: colors.danger },
  footerBottomRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  estimateLabel: { color: colors.textMuted, fontSize: 10, textTransform: 'uppercase', fontWeight: 'bold', letterSpacing: 1 },
  estimateValue: { color: colors.textMain, fontSize: 26, fontWeight: '900', marginTop: 4, letterSpacing: -0.5 },
  badgeBox: { backgroundColor: (colors.success || '#34C759') + '1A', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, marginBottom: 4 },
  badgeText: { color: colors.success || '#34C759', fontSize: 10, fontWeight: 'bold' },
});