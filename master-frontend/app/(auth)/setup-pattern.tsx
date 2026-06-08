import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useMemo, useRef, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CustomAlert } from "../../components/ui/CustomAlert";
import { PatternUnlock } from "../../components/ui/PatternUnlock";
import { useThemeColors } from "../../hooks/use-theme-colors";
import { getStyles } from "../../styles/setup-pattern.styles"; // ✅ CSS EXTERNO IMPORTADO

export default function SetupPatternScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors(); 
  const styles = useMemo(() => getStyles(colors), [colors]); // ✅ ESTILOS APLICADOS
  
  const params = useLocalSearchParams();
  const isUpdate = params.update === "true"; 

  const [step, setStep] = useState<"DRAW" | "CONFIRM">("DRAW");
  const [firstPattern, setFirstPattern] = useState<number[]>([]);
  
  const stepRef = useRef<"DRAW" | "CONFIRM">("DRAW");
  const firstPatternRef = useRef<number[]>([]);

  const [alertConfig, setAlertConfig] = useState({ 
    visible: false, title: "", message: "", type: "error" as any, onClose: () => {} 
  });

  const showAlert = (title: string, message: string, type: any, customOnClose?: () => void) => {
    setAlertConfig({ 
      visible: true, title, message, type, 
      onClose: () => {
        setAlertConfig((prev) => ({ ...prev, visible: false }));
        if (customOnClose) customOnClose();
      } 
    });
  };

  const handlePatternComplete = async (pattern: number[]) => {
    if (pattern.length < 4) {
      showAlert("Padrão curto", "Por favor, conecte pelo menos 4 pontos.", "warning");
      return;
    }

    if (stepRef.current === "DRAW") {
      setFirstPattern([...pattern]); 
      setStep("CONFIRM");
      firstPatternRef.current = [...pattern];
      stepRef.current = "CONFIRM";
    } else {
      const currentFirstPattern = firstPatternRef.current;
      const isMatch = pattern.length === currentFirstPattern.length && pattern.every((val, i) => val === currentFirstPattern[i]);

      if (isMatch) {
        try {
          await SecureStore.setItemAsync("master_user_pattern", JSON.stringify(pattern));
          if (isUpdate) router.back();
          else router.replace("/(tabs)");
        } catch (error) {
          showAlert("Erro", "Não foi possível salvar o padrão.", "error");
        }
      } else {
        showAlert("Padrões diferentes", "Os desenhos não coincidem. Tente novamente.", "error", () => {
          setFirstPattern([]);
          setStep("DRAW");
          firstPatternRef.current = [];
          stepRef.current = "DRAW";
        });
      }
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {isUpdate && (
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Feather name="arrow-left" size={20} color={colors.textMain} />
        </TouchableOpacity>
      )}

      <View style={styles.contentWrapper}>
        <View style={styles.headerSection}>
          <View style={styles.iconBox}>
            <Feather name={step === "DRAW" ? "shield" : "check"} size={28} color={colors.primary} />
          </View>
          <Text style={styles.titleText}>
            {step === "DRAW" ? "Crie seu padrão de acesso" : "Confirme seu padrão"}
          </Text>
          <Text style={styles.subtitleText}>
            {step === "DRAW" ? "Conecte pelo menos 4 pontos." : "Desenhe o mesmo padrão novamente para confirmar."}
          </Text>
        </View>

        <PatternUnlock onComplete={handlePatternComplete} containerSize={320} />

        {step === "CONFIRM" && (
          <TouchableOpacity 
            onPress={() => { 
              setStep("DRAW"); 
              setFirstPattern([]); 
              stepRef.current = "DRAW"; 
              firstPatternRef.current = []; 
            }} 
            style={styles.redrawButton}
          >
            <Text style={styles.redrawText}>Redesenhar padrão</Text>
          </TouchableOpacity>
        )}
      </View>

      <CustomAlert 
        visible={alertConfig.visible} 
        title={alertConfig.title} 
        message={alertConfig.message} 
        type={alertConfig.type} 
        onClose={alertConfig.onClose} 
      />
    </View>
  );
}