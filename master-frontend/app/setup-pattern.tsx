import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useState, useRef } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PatternUnlock } from "../components/ui/PatternUnlock";
import { CustomAlert } from "../components/ui/CustomAlert";
import { useThemeColors } from "../hooks/use-theme-colors"; 

export default function SetupPatternScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors(); // <-- HOOK AQUI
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
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      {isUpdate && (
        <TouchableOpacity onPress={() => router.back()} className="m-6 h-10 w-10 items-center justify-center rounded-full border border-border bg-surface shadow-sm">
          {/* CORRIGIDO */}
          <Feather name="arrow-left" size={20} color={colors.textMain} />
        </TouchableOpacity>
      )}

      <View className="flex-1 items-center justify-center px-6">
        <View className="mb-10 items-center">
          <View className="mb-6 h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            {/* CORRIGIDO */}
            <Feather name={step === "DRAW" ? "shield" : "check"} size={28} color={colors.primary} />
          </View>
          <Text className="text-[24px] font-bold text-text-main text-center">
            {step === "DRAW" ? "Crie seu padrão de acesso" : "Confirme seu padrão"}
          </Text>
          <Text className="mt-2 text-[14px] text-text-muted text-center">
            {step === "DRAW" ? "Conecte pelo menos 4 pontos." : "Desenhe o mesmo padrão novamente para confirmar."}
          </Text>
        </View>

        <PatternUnlock onComplete={handlePatternComplete} containerSize={320} />

        {step === "CONFIRM" && (
          <TouchableOpacity onPress={() => { setStep("DRAW"); setFirstPattern([]); stepRef.current = "DRAW"; firstPatternRef.current = []; }} className="mt-10">
            <Text className="font-bold text-primary">Redesenhar padrão</Text>
          </TouchableOpacity>
        )}
      </View>

      <CustomAlert visible={alertConfig.visible} title={alertConfig.title} message={alertConfig.message} type={alertConfig.type} onClose={alertConfig.onClose} />
    </View>
  );
}