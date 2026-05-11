import React, { useState, useCallback, useMemo } from "react";
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import MapView, { Marker } from "react-native-maps";
import * as Location from "expo-location";
import { apiFetch } from "@/services/api";
import { useThemeColors } from "../hooks/use-theme-colors";

interface Transaction {
  id: string;
  amount: number;
  description: string;
  travelCity: string | null;
  locationName: string | null;
  type: string;
}

export default function TravelsScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [markers, setMarkers] = useState<any[]>([]);

  useFocusEffect(
    useCallback(() => {
      loadTransactions();
    }, [])
  );

  const loadTransactions = async () => {
    setIsLoading(true);
    try {
      const res = await apiFetch("/transactions", { method: "GET" });
      if (res.ok) {
        const data = await res.json();
        setTransactions(data);
        generateMarkers(data);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  // ✅ INTELIGÊNCIA: Transforma os nomes das cidades do banco em coordenadas para o Mapa
  const generateMarkers = async (txs: Transaction[]) => {
    const citiesWithSpend = txs.filter(t => t.travelCity && t.type === "EXPENSE");
    const uniqueCities = Array.from(new Set(citiesWithSpend.map(t => t.travelCity)));
    
    const newMarkers = [];
    for (const city of uniqueCities) {
      try {
        const geo = await Location.geocodeAsync(city!);
        if (geo.length > 0) {
          const totalInCity = citiesWithSpend
            .filter(t => t.travelCity === city)
            .reduce((acc, curr) => acc + curr.amount, 0);
          
          newMarkers.push({
            city,
            latitude: geo[0].latitude,
            longitude: geo[0].longitude,
            amount: totalInCity
          });
        }
      } catch (e) {}
    }
    setMarkers(newMarkers);
  };

  // ✅ LÓGICA DE AGRUPAMENTO (Requisito RF20)
  const cityGroups = useMemo(() => {
    const groups: Record<string, { total: number; count: number }> = {};
    transactions.forEach(tx => {
      if (tx.type === "EXPENSE" && tx.travelCity) {
        if (!groups[tx.travelCity]) groups[tx.travelCity] = { total: 0, count: 0 };
        groups[tx.travelCity].total += tx.amount;
        groups[tx.travelCity].count += 1;
      }
    });
    return Object.entries(groups).sort((a, b) => b[1].total - a[1].total);
  }, [transactions]);

  const formatCurrency = (val: number) => val.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      {/* HEADER */}
      <View className="flex-row items-center px-6 py-4">
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 bg-surface border border-border rounded-full items-center justify-center shadow-sm">
          <Feather name="chevron-left" size={20} color={colors.textMain} />
        </TouchableOpacity>
        <Text className="ml-4 text-text-main text-[20px] font-bold">Modo Viagem</Text>
      </View>

      {/* MAPA (Exigência do Professor) */}
      <View className="h-64 mx-6 rounded-[24px] overflow-hidden border border-border shadow-sm mb-6">
        <MapView 
          style={{ flex: 1 }}
          initialRegion={{
            latitude: -23.1791, // FATEC SJC como fallback
            longitude: -45.8872,
            latitudeDelta: 10,
            longitudeDelta: 10,
          }}
        >
          {markers.map((m, i) => (
            <Marker 
              key={i} 
              coordinate={{ latitude: m.latitude, longitude: m.longitude }}
              title={m.city}
              description={`Gasto total: ${formatCurrency(m.amount)}`}
            />
          ))}
        </MapView>
      </View>

      <ScrollView contentContainerClassName="px-6 pb-20" showsVerticalScrollIndicator={false}>
        <View className="flex-row items-center mb-4">
          <Feather name="filter" size={14} color={colors.primary} />
          <Text className="ml-2 text-text-muted text-[12px] font-bold uppercase tracking-widest">Resumo por Localidade</Text>
        </View>

        {isLoading ? (
          <ActivityIndicator color={colors.primary} />
        ) : cityGroups.length === 0 ? (
          <View className="bg-surface border border-dashed border-border p-8 rounded-2xl items-center">
            <Feather name="map-pin" size={32} color={colors.textMuted} />
            <Text className="text-text-muted mt-2 text-center">Nenhum gasto com localização registrada.</Text>
          </View>
        ) : (
          cityGroups.map(([city, data]) => (
            <View key={city} className="bg-surface border border-border p-5 rounded-2xl mb-3 flex-row items-center justify-between shadow-sm">
              <View className="flex-1">
                <Text className="text-text-main font-bold text-[16px]">{city}</Text>
                <Text className="text-text-muted text-[12px]">{data.count} despesas registradas</Text>
              </View>
              <Text className="text-danger font-bold text-[16px]">{formatCurrency(data.total)}</Text>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}