import React, { useMemo } from 'react';
import { View, Text } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import { useThemeColors } from '../../hooks/use-theme-colors';
import { Feather } from '@expo/vector-icons';

interface Props {
  currentBalance: number;
  monthlySavings: number; // Saldo que sobra no mês (Entradas - Saídas)
}

export function SavingsProjection({ currentBalance, monthlySavings }: Props) {
  const colors = useThemeColors();

  const projectionData = useMemo(() => {
    const data = [];
    const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const startMonth = new Date().getMonth();

    // Projetamos os próximos 12 meses
    for (let i = 0; i <= 11; i++) {
      const projectedValue = currentBalance + (monthlySavings * i);
      const monthIndex = (startMonth + i) % 12;
      
      data.push({
        value: projectedValue > 0 ? projectedValue : 0,
        label: months[monthIndex],
        dataPointText: i === 11 ? `R$ ${Math.round(projectedValue / 1000)}k` : undefined,
      });
    }
    return data;
  }, [currentBalance, monthlySavings]);

  const totalInOneYear = currentBalance + (monthlySavings * 12);

  return (
    <View className="bg-surface border border-border rounded-[24px] p-6 mb-8 shadow-sm">
      <View className="flex-row items-center justify-between mb-6">
        <View>
          <Text className="text-text-main text-[16px] font-bold">Projeção de Economia</Text>
          <Text className="text-text-muted text-[12px]">Estimativa para os próximos 12 meses</Text>
        </View>
        <View className="bg-primary/10 p-2 rounded-full">
          <Feather name="trending-up" size={18} color={colors.primary} />
        </View>
      </View>

      <View className="mb-6">
        <LineChart
          data={projectionData}
          height={180}
          width={280}
          initialSpacing={10}
          color={colors.primary}
          thickness={3}
          hideRules
          hideYAxisText
          yAxisColor="transparent"
          xAxisColor={colors.border}
          noOfSections={3}
          areaChart
          startFillColor={colors.primary}
          endFillColor="transparent"
          startOpacity={0.2}
          endOpacity={0}
          spacing={35}
          dataPointsColor={colors.primary}
          pointerConfig={{
            pointerStripColor: colors.primary,
            pointerStripWidth: 2,
            pointerColor: colors.primary,
            radius: 4,
            pointerLabelComponent: (items: any) => (
              <View className="bg-text-main px-2 py-1 rounded-lg">
                <Text className="text-white text-[10px] font-bold">R$ {items[0].value.toLocaleString('pt-BR')}</Text>
              </View>
            ),
          }}
        />
      </View>

      <View className="border-t border-border pt-4">
        <Text className="text-text-muted text-[11px] uppercase font-bold tracking-wider">Patrimônio Estimado (1 ano)</Text>
        <Text className="text-text-main text-[22px] font-extrabold mt-1">
          R$ {totalInOneYear.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
        </Text>
        <Text className={`text-[12px] font-bold mt-1 ${monthlySavings >= 0 ? 'text-success' : 'text-danger'}`}>
          {monthlySavings >= 0 
            ? `+ R$ ${(monthlySavings * 12).toLocaleString('pt-BR')} economizados no período`
            : `Alerta: Ritmo de gastos atual reduz seu patrimônio.`}
        </Text>
      </View>
    </View>
  );
}