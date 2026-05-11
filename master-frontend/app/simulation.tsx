import React, { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, TextInput } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useThemeColors } from "../hooks/use-theme-colors";

export default function SimulationScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();

  const [initialAmount, setInitialAmount] = useState("");
  const [monthlyDeposit, setMonthlyDeposit] = useState("");
  const [interestRate, setInterestRate] = useState("");
  const [period, setPeriod] = useState("");

  const [rateType, setRateType] = useState<"MONTHLY" | "YEARLY">("YEARLY");
  const [periodType, setPeriodType] = useState<"MONTHS" | "YEARS">("YEARS");

  const [result, setResult] = useState<{ total: number; invested: number; interest: number } | null>(null);

  const formatCurrency = (value: number) => value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const calculateCompoundInterest = () => {
    // Tratamento de input BR (, para .)
    const p = parseFloat(initialAmount.replace(/\./g, "").replace(",", ".")) || 0;
    const pmt = parseFloat(monthlyDeposit.replace(/\./g, "").replace(",", ".")) || 0;
    const r = parseFloat(interestRate.replace(",", ".")) / 100 || 0;
    const t = parseInt(period, 10) || 0;

    if (t === 0) return; // Não calcula se não houver tempo

    // Padroniza tudo para meses
    const i = rateType === "YEARLY" ? Math.pow(1 + r, 1 / 12) - 1 : r;
    const n = periodType === "YEARS" ? t * 12 : t;

    let totalAmount = 0;
    if (i === 0) {
      totalAmount = p + (pmt * n);
    } else {
      totalAmount = p * Math.pow(1 + i, n) + pmt * ((Math.pow(1 + i, n) - 1) / i);
    }

    const totalInvested = p + (pmt * n);
    const totalInterest = totalAmount - totalInvested;

    setResult({
      total: totalAmount,
      invested: totalInvested,
      interest: totalInterest > 0 ? totalInterest : 0
    });
  };

  const InputField = ({ label, value, onChangeText, placeholder, rightComponent }: any) => (
    <View className="mb-4">
      <Text className="text-text-muted text-[11px] font-bold tracking-[1px] mb-2 uppercase">{label}</Text>
      <View className="flex-row items-center bg-surface border border-border rounded-2xl px-4 h-14 shadow-sm">
        <TextInput
          value={value}
          onChangeText={onChangeText}
          keyboardType="numeric"
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          className="flex-1 text-text-main text-[16px] font-bold"
        />
        {rightComponent}
      </View>
    </View>
  );

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      
      {/* HEADER */}
      <View className="flex-row items-center justify-between px-6 py-4">
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 bg-surface border border-border rounded-full items-center justify-center shadow-sm">
          <Feather name="chevron-left" size={20} color={colors.textMain} />
        </TouchableOpacity>
        <Text className="text-text-main text-[18px] font-bold">Simulador</Text>
        <View className="w-10" />
      </View>

      <ScrollView contentContainerClassName="px-6 pb-24" showsVerticalScrollIndicator={false}>
        
        <View className="bg-primary/10 border border-primary/20 p-4 rounded-2xl mb-6 flex-row items-start shadow-sm mt-4">
          <Feather name="info" size={20} color={colors.primary} className="mt-0.5" />
          <Text className="text-text-main text-[13px] ml-3 flex-1 leading-relaxed">
            Descubra o poder dos juros compostos. Simule como os seus aportes mensais podem crescer ao longo do tempo.
          </Text>
        </View>

        <InputField label="Valor Inicial (R$)" placeholder="0,00" value={initialAmount} onChangeText={setInitialAmount} />
        
        <InputField label="Aporte Mensal (R$)" placeholder="0,00" value={monthlyDeposit} onChangeText={setMonthlyDeposit} />

        <InputField 
          label="Taxa de Juros (%)" 
          placeholder="Ex: 10" 
          value={interestRate} 
          onChangeText={setInterestRate} 
          rightComponent={
            <TouchableOpacity onPress={() => setRateType(rateType === "YEARLY" ? "MONTHLY" : "YEARLY")} className="bg-background border border-border px-3 py-1.5 rounded-lg">
              <Text className="text-text-main font-bold text-[12px]">{rateType === "YEARLY" ? "Ao Ano" : "Ao Mês"}</Text>
            </TouchableOpacity>
          }
        />

        <InputField 
          label="Prazo" 
          placeholder="Ex: 5" 
          value={period} 
          onChangeText={setPeriod} 
          rightComponent={
            <TouchableOpacity onPress={() => setPeriodType(periodType === "YEARS" ? "MONTHS" : "YEARS")} className="bg-background border border-border px-3 py-1.5 rounded-lg">
              <Text className="text-text-main font-bold text-[12px]">{periodType === "YEARS" ? "Anos" : "Meses"}</Text>
            </TouchableOpacity>
          }
        />

        <TouchableOpacity onPress={calculateCompoundInterest} activeOpacity={0.8} className="h-14 rounded-2xl items-center justify-center bg-primary shadow-lg mt-4 mb-8">
          <Text className="text-white text-[16px] font-bold tracking-[0.5px]">Calcular Rendimento</Text>
        </TouchableOpacity>

        {result && (
          <View className="bg-surface border border-border rounded-[24px] p-6 shadow-sm">
            <Text className="text-text-muted text-[12px] font-bold tracking-[1.5px] mb-2 uppercase text-center">Valor Total Final</Text>
            <Text className="text-primary text-[36px] font-extrabold text-center tracking-tight mb-6">
              R$ {formatCurrency(result.total)}
            </Text>

            <View className="flex-row justify-between mb-4 border-b border-border pb-4">
              <View>
                <Text className="text-text-muted text-[12px] mb-1">Total Investido</Text>
                <Text className="text-text-main text-[16px] font-bold">R$ {formatCurrency(result.invested)}</Text>
              </View>
              <View className="items-end">
                <Text className="text-text-muted text-[12px] mb-1">Juros Ganhos</Text>
                <Text className="text-[#34C759] text-[16px] font-bold">+ R$ {formatCurrency(result.interest)}</Text>
              </View>
            </View>

            <View className="flex-row h-3 w-full bg-border rounded-full overflow-hidden mt-2">
               <View className="h-full bg-text-main" style={{ width: `${(result.invested / result.total) * 100}%` }} />
               <View className="h-full bg-[#34C759]" style={{ width: `${(result.interest / result.total) * 100}%` }} />
            </View>
            <View className="flex-row justify-between mt-2">
              <View className="flex-row items-center"><View className="w-2 h-2 rounded-full bg-text-main mr-1" /><Text className="text-[10px] text-text-muted">Seu dinheiro</Text></View>
              <View className="flex-row items-center"><View className="w-2 h-2 rounded-full bg-[#34C759] mr-1" /><Text className="text-[10px] text-text-muted">Rendimentos</Text></View>
            </View>
          </View>
        )}

      </ScrollView>
    </View>
  );
}