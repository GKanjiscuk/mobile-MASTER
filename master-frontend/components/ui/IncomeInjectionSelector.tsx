import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, TextInput, Alert, StyleSheet } from 'react-native';
import { Feather } from "@expo/vector-icons";
import { useThemeColors } from "../../hooks/use-theme-colors";

interface Props { incomeType: "AUTO" | "MANUAL"; onIncomeTypeChange: (type: "AUTO" | "MANUAL") => void; incomeDay: string; onIncomeDayChange: (day: string) => void; isEditable?: boolean; }

export const IncomeInjectionSelector: React.FC<Props> = ({ incomeType, onIncomeTypeChange, incomeDay, onIncomeDayChange, isEditable = true }) => {
  const colors = useThemeColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const handlePress = (type: "AUTO" | "MANUAL") => {
    if (isEditable) onIncomeTypeChange(type);
    else Alert.alert("Modo de Leitura", "Clique no botão 'Editar' acima para alterar as configurações.");
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Como adicionar esta renda?</Text>
      
      <TouchableOpacity 
        onPress={() => handlePress("AUTO")} activeOpacity={isEditable ? 0.7 : 1}
        style={[styles.optionCard, incomeType === "AUTO" ? styles.optionActive : styles.optionInactive, !isEditable && incomeType !== "AUTO" && { opacity: 0.4 }]}
      >
        <View style={[styles.iconBox, incomeType === "AUTO" ? { backgroundColor: colors.primary, borderWidth: 0 } : {}]}>
          <Feather name="calendar" size={18} color={incomeType === "AUTO" ? "#FFF" : colors.textMuted} />
        </View>
        <View style={styles.optionTextContent}>
          <Text style={[styles.optionTitle, incomeType === "AUTO" ? { color: colors.primary } : {}]}>Automática</Text>
          <Text style={styles.optionDesc}>Adiciona ao saldo todo mês</Text>
        </View>
        {incomeType === "AUTO" && <Feather name="check-circle" size={20} color={colors.primary} />}
      </TouchableOpacity>

      {incomeType === "AUTO" && (
        <View style={styles.daySelectorRow}>
          <Text style={styles.daySelectorLabel}>Dia do mês:</Text>
          <View style={styles.daySelectorInputRow}>
            <TextInput 
              style={[styles.dayInput, isEditable ? { color: colors.primary } : { color: colors.textMuted }]}
              value={incomeDay} onChangeText={onIncomeDayChange} keyboardType="numeric" maxLength={2} editable={isEditable}
            />
            {isEditable && <Feather name="edit-3" size={12} color={colors.primary} />}
          </View>
        </View>
      )}

      <TouchableOpacity 
        onPress={() => handlePress("MANUAL")} activeOpacity={isEditable ? 0.7 : 1}
        style={[styles.optionCard, incomeType === "MANUAL" ? styles.optionActive : styles.optionInactive, !isEditable && incomeType !== "MANUAL" && { opacity: 0.4 }]}
      >
        <View style={[styles.iconBox, incomeType === "MANUAL" ? { backgroundColor: colors.primary, borderWidth: 0 } : {}]}>
          <Feather name="edit-2" size={18} color={incomeType === "MANUAL" ? "#FFF" : colors.textMuted} />
        </View>
        <View style={styles.optionTextContent}>
          <Text style={[styles.optionTitle, incomeType === "MANUAL" ? { color: colors.primary } : {}]}>Manual</Text>
          <Text style={styles.optionDesc}>Eu registro quando receber</Text>
        </View>
        {incomeType === "MANUAL" && <Feather name="check-circle" size={20} color={colors.primary} />}
      </TouchableOpacity>
    </View>
  );
};

const createStyles = (colors: any) => StyleSheet.create({
  container: { gap: 12 },
  label: { fontSize: 14, fontWeight: 'bold', color: colors.textMain, marginBottom: 4 },
  optionCard: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 20, borderWidth: 2 },
  optionActive: { borderColor: colors.primary, backgroundColor: colors.primary + '0D' },
  optionInactive: { borderColor: colors.border, backgroundColor: colors.background },
  iconBox: { height: 40, width: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  optionTextContent: { marginLeft: 16, flex: 1 },
  optionTitle: { fontWeight: 'bold', fontSize: 15, color: colors.textMain },
  optionDesc: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  daySelectorRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, marginLeft: 16 },
  daySelectorLabel: { color: colors.textMain, fontSize: 13, fontWeight: '500' },
  daySelectorInputRow: { flexDirection: 'row', alignItems: 'center' },
  dayInput: { fontWeight: 'bold', fontSize: 16, width: 40, textAlign: 'center' },
});