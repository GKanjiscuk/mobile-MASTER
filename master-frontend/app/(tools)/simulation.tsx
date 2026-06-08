import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useThemeColors } from "../../hooks/use-theme-colors";
import { getStyles } from "../../styles/simulation.styles";

// 👇 Importação da matemática separada
import { simulateInvestment } from "../../utils/calculations";

export default function SimulationScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const [initialAmount, setInitialAmount] = useState("");
  const [monthlyDeposit, setMonthlyDeposit] = useState("");
  const [interestRate, setInterestRate] = useState("");
  const [period, setPeriod] = useState("");

  const [rateType, setRateType] = useState<"MONTHLY" | "YEARLY">("YEARLY");
  const [periodType, setPeriodType] = useState<"MONTHS" | "YEARS">("YEARS");

  const [result, setResult] = useState<{ total: number; invested: number; interest: number } | null>(null);

  const formatCurrency = (value: number) => value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // 👇 Função limpa que apenas chama o "cérebro" matemático e atualiza o ecrã
  const calculateCompoundInterest = () => {
    const simulationResult = simulateInvestment(
      initialAmount,
      monthlyDeposit,
      interestRate,
      period,
      rateType,
      periodType
    );

    if (simulationResult) {
      setResult(simulationResult);
    }
  };

  const InputField = ({ label, value, onChangeText, placeholder, rightComponent }: any) => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <View style={styles.inputWrapper}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          keyboardType="numeric"
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          style={styles.input}
        />
        {rightComponent}
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Feather name="chevron-left" size={20} color={colors.textMain} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Simulador</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        <View style={styles.infoBox}>
          <Feather name="info" size={20} color={colors.primary} style={styles.infoIcon} />
          <Text style={styles.infoText}>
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
            <TouchableOpacity onPress={() => setRateType(rateType === "YEARLY" ? "MONTHLY" : "YEARLY")} style={styles.rightButton}>
              <Text style={styles.rightButtonText}>{rateType === "YEARLY" ? "Ao Ano" : "Ao Mês"}</Text>
            </TouchableOpacity>
          }
        />

        <InputField 
          label="Prazo" 
          placeholder="Ex: 5" 
          value={period} 
          onChangeText={setPeriod} 
          rightComponent={
            <TouchableOpacity onPress={() => setPeriodType(periodType === "YEARS" ? "MONTHS" : "YEARS")} style={styles.rightButton}>
              <Text style={styles.rightButtonText}>{periodType === "YEARS" ? "Anos" : "Meses"}</Text>
            </TouchableOpacity>
          }
        />

        <TouchableOpacity onPress={calculateCompoundInterest} activeOpacity={0.8} style={styles.calculateBtn}>
          <Text style={styles.calculateBtnText}>Calcular Rendimento</Text>
        </TouchableOpacity>

        {result && (
          <View style={styles.resultCard}>
            <Text style={styles.resultTitle}>Valor Total Final</Text>
            <Text style={styles.resultTotal}>
              R$ {formatCurrency(result.total)}
            </Text>

            <View style={styles.resultRow}>
              <View>
                <Text style={styles.resultSubLabel}>Total Investido</Text>
                <Text style={styles.resultSubValueMain}>R$ {formatCurrency(result.invested)}</Text>
              </View>
              <View style={styles.resultItemsEnd}>
                <Text style={styles.resultSubLabel}>Juros Ganhos</Text>
                <Text style={styles.resultSubValueSuccess}>+ R$ {formatCurrency(result.interest)}</Text>
              </View>
            </View>

            <View style={styles.progressTrack}>
               <View style={[styles.progressInvested, { width: `${(result.invested / result.total) * 100}%` }]} />
               <View style={[styles.progressInterest, { width: `${(result.interest / result.total) * 100}%` }]} />
            </View>
            
            <View style={styles.legendRow}>
              <View style={styles.legendItem}>
                <View style={styles.legendDotMain} />
                <Text style={styles.legendText}>Seu dinheiro</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={styles.legendDotSuccess} />
                <Text style={styles.legendText}>Rendimentos</Text>
              </View>
            </View>
          </View>
        )}

      </ScrollView>
    </View>
  );
}