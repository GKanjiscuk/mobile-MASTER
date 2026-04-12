import React, { useState, useCallback, useMemo } from "react";
import { View, Text, TouchableOpacity, ActivityIndicator, SectionList, TextInput } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { apiFetch } from "@/services/api";
import { TransactionCard, Transaction } from "../components/ui/TransactionCard";
import { CustomAlert } from "../components/ui/CustomAlert";

export default function AllTransactionsScreen() {
  const insets = useSafeAreaInsets();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [transactionToDelete, setTransactionToDelete] = useState<Transaction | null>(null);
  
  const [searchQuery, setSearchQuery] = useState("");

  useFocusEffect(
    useCallback(() => {
      fetchTransactions();
    }, [])
  );

  const fetchTransactions = async () => {
    try {
      setIsLoading(true);
      const response = await apiFetch("/transactions", { method: "GET" });
      if (!response.ok) throw new Error("Falha ao buscar transações");
      const data = await response.json();
      setTransactions(data);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const executeDeleteTransaction = async () => {
    if (!transactionToDelete) return;
    try {
      await apiFetch(`/transactions/${transactionToDelete.id}`, { method: "DELETE" });
      await fetchTransactions();
    } catch (error) {
      console.error(error);
    } finally {
      setTransactionToDelete(null);
    }
  };

  // ── AGRUPAMENTO E FILTRO (Em tempo real) ──
  const groupedTransactions = useMemo(() => {
    const groups: Record<string, Transaction[]> = {};
    const query = searchQuery.toLowerCase().trim();
    
    // 1. Primeiro filtramos a lista inteira baseada na busca
    const filteredTransactions = transactions.filter(tx => {
      if (!query) return true; // Se não tem busca, mostra tudo
      
      const descMatch = tx.description.toLowerCase().includes(query);
      const catMatch = tx.categoryName && tx.categoryName.toLowerCase().includes(query);
      
      return descMatch || catMatch; // Busca tanto na descrição quanto na categoria
    });

    // 2. Depois agrupamos os resultados por data
    filteredTransactions.forEach(tx => {
      const dateKey = tx.date.split("T")[0]; 
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(tx);
    });

    // 3. Convertemos para o formato do SectionList
    return Object.keys(groups)
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())
      .map(date => ({
        title: date,
        data: groups[date].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      }));
  }, [transactions, searchQuery]);

  const formatSectionDate = (dateString: string) => {
    const date = new Date(dateString + "T12:00:00"); 
    const today = new Date();
    
    if (date.toDateString() === today.toDateString()) return "Hoje";
    
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) return "Ontem";

    const day = date.getDate();
    const month = date.toLocaleString('pt-BR', { month: 'long' });
    const year = date.getFullYear();

    if (year === today.getFullYear()) {
      return `${day} de ${month}`;
    }
    return `${day} de ${month} de ${year}`;
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#0D0D0D", paddingTop: insets.top }}>
      
      {/* Header Fixo */}
      <View className="flex-row items-center px-6 py-4">
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 bg-[#1C1C1E] border border-[#2C2C2E] rounded-full items-center justify-center">
          <Feather name="chevron-left" size={20} color="#E5E5EA" />
        </TouchableOpacity>
        <Text className="text-[#E5E5EA] text-[18px] font-bold ml-4">Histórico Completo</Text>
      </View>

      {/* ── BARRA DE BUSCA ── */}
      <View className="px-6 pb-4 border-b border-[#2C2C2E]/50">
        <View className="flex-row items-center bg-[#1C1C1E] rounded-2xl px-4 py-3 border border-[#2C2C2E]">
          <Feather name="search" size={18} color="#636366" />
          <TextInput
            className="flex-1 text-[#E5E5EA] ml-3 text-[14px] font-medium"
            placeholder="Buscar transação ou categoria..."
            placeholderTextColor="#636366"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")} hitSlop={15}>
              <Feather name="x-circle" size={18} color="#636366" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color="#00D6BA" style={{ marginTop: 40 }} />
      ) : (
        <SectionList
          sections={groupedTransactions}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <TransactionCard 
              item={item} 
              isBalanceVisible={true} 
              onLongPress={() => setTransactionToDelete(item)} 
            />
          )}
          renderSectionHeader={({ section: { title } }) => (
            <View className="flex-row items-center mt-6 mb-4">
              <Text className="text-[#636366] text-[12px] font-bold uppercase tracking-wider">
                {formatSectionDate(title)}
              </Text>
              <View className="flex-1 h-[1px] bg-[#2C2C2E] ml-4" />
            </View>
          )}
          ListEmptyComponent={() => (
            <View className="items-center py-20">
              <Feather name="search" size={48} color="#2C2C2E" />
              <Text className="text-[#636366] mt-4 font-semibold text-center">
                {searchQuery ? `Nenhum resultado para "${searchQuery}"` : "Nenhuma transação encontrada."}
              </Text>
            </View>
          )}
        />
      )}

      <CustomAlert 
        visible={!!transactionToDelete}
        title="Excluir Transação"
        message={`Deseja apagar "${transactionToDelete?.description}"?`}
        type="confirm"
        confirmText="Excluir"
        onClose={() => setTransactionToDelete(null)}
        onConfirm={executeDeleteTransaction}
      />
    </View>
  );
}