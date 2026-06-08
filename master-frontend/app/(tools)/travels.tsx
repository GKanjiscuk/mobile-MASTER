import { apiFetch } from "@/services/api";
import { Feather } from "@expo/vector-icons";
import * as Location from "expo-location";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useThemeColors } from "../../hooks/use-theme-colors";

import { getStyles } from "../../styles/travels.styles";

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
  const styles = useMemo(() => getStyles(colors), [colors]); 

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
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Feather name="chevron-left" size={20} color={colors.textMain} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Modo Viagem</Text>
      </View>

      {/* MAPA (Exigência do Professor) */}
      <View style={styles.mapContainer}>
        <MapView 
          style={styles.map}
          initialRegion={{
            latitude: -23.1791, 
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

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.filterRow}>
          <Feather name="filter" size={14} color={colors.primary} />
          <Text style={styles.filterText}>Resumo por Localidade</Text>
        </View>

        {isLoading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : cityGroups.length === 0 ? (
          <View style={styles.emptyState}>
            <Feather name="map-pin" size={32} color={colors.textMuted} />
            <Text style={styles.emptyStateText}>Nenhum gasto com localização registada.</Text>
          </View>
        ) : (
          cityGroups.map(([city, data]) => (
            <View key={city} style={styles.cityCard}>
              <View style={styles.cityCardLeft}>
                <Text style={styles.cityName}>{city}</Text>
                <Text style={styles.cityCount}>{data.count} despesas registadas</Text>
              </View>
              <Text style={styles.cityTotal}>{formatCurrency(data.total)}</Text>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}