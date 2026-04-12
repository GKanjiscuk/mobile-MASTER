import React from "react";
import { View, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function MockScreen() {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: "#0D0D0D", paddingTop: insets.top + 20, paddingHorizontal: 24 }}>
      <Text className="text-[#E5E5EA] text-[28px] font-bold tracking-tight mb-2">
        Orçamentos
      </Text>
      <View className="flex-1 items-center justify-center">
        <Text className="text-[#00D6BA] text-[18px] font-bold tracking-[3px]">EM BREVE</Text>
        <Text className="text-[#636366] text-[12px] mt-1">Funcionalidade em desenvolvimento.</Text>
      </View>
    </View>
  );
}