import { apiFetch } from "@/services/api";
import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  SectionList,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CustomAlert } from "../components/ui/CustomAlert";
import { Transaction, TransactionCard } from "../components/ui/TransactionCard";
import { useThemeColors } from "../hooks/use-theme-colors";

export default function AllTransactionsScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [transactionToDelete, setTransactionToDelete] =
    useState<Transaction | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null);

  useFocusEffect(
    useCallback(() => {
      fetchTransactions();
    }, []),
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
      await apiFetch(`/transactions/${transactionToDelete.id}`, {
        method: "DELETE",
      });

      if (selectedTransaction?.id === transactionToDelete.id) {
        setSelectedTransaction(null);
      }

      await fetchTransactions();
    } catch (error) {
      console.error(error);
    } finally {
      setTransactionToDelete(null);
    }
  };

  const groupedTransactions = useMemo(() => {
    const groups: Record<string, Transaction[]> = {};
    const query = searchQuery.toLowerCase().trim();

    const filteredTransactions = transactions.filter((tx) => {
      if (!query) return true;
      const descMatch = tx.description.toLowerCase().includes(query);
      const catMatch =
        tx.categoryName && tx.categoryName.toLowerCase().includes(query);
      return descMatch || catMatch;
    });

    filteredTransactions.forEach((tx) => {
      const dateKey = tx.date.split("T")[0];
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(tx);
    });

    return Object.keys(groups)
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())
      .map((date) => ({
        title: date,
        data: groups[date].sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
        ),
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
    const month = date.toLocaleString("pt-BR", { month: "long" });
    const year = date.getFullYear();

    if (year === today.getFullYear()) return `${day} de ${month}`;
    return `${day} de ${month} de ${year}`;
  };

  const formatCurrency = (value: number) =>
    value.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const formatDetailedDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center px-6 py-4">
        <TouchableOpacity
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-full border border-border bg-surface shadow-sm"
        >
          <Feather name="chevron-left" size={20} color="black" />
        </TouchableOpacity>
        <Text className="ml-4 text-[18px] font-bold text-text-main">
          Histórico Completo
        </Text>
      </View>

      <View className="px-6 pb-4 drop-shadow-sm">
        <View className="flex-row items-center rounded-2xl border border-border bg-surface px-4 py-3 shadow-sm">
          <Feather name="search" size={18} color={colors.textMuted} />
          <TextInput
            className="ml-3 flex-1 text-[14px] font-medium text-text-main"
            placeholder="Buscar transação ou categoria..."
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")} hitSlop={15}>
              <Feather name="x-circle" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {isLoading ? (
        <ActivityIndicator
          size="large"
          color={colors.primary}
          style={{ marginTop: 40 }}
        />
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
              onPress={() => setSelectedTransaction(item)} // <-- ABRIR O MODAL
            />
          )}
          renderSectionHeader={({ section: { title } }) => (
            <View className="mb-4 mt-6 flex-row items-center">
              <Text className="text-[12px] font-bold uppercase tracking-wider text-text-muted">
                {formatSectionDate(title)}
              </Text>
              <View className="ml-4 h-[1px] flex-1 bg-border" />
            </View>
          )}
          ListEmptyComponent={() => (
            <View className="items-center py-20">
              <Feather name="search" size={48} color={colors.border} />
              <Text className="mt-4 text-center font-semibold text-text-muted">
                {searchQuery
                  ? `Nenhum resultado para "${searchQuery}"`
                  : "Nenhuma transação encontrada."}
              </Text>
            </View>
          )}
        />
      )}

      {/* MODAL DE DETALHES DA TRANSAÇÃO (BOTTOM SHEET) */}
      <Modal
        visible={!!selectedTransaction}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedTransaction(null)}
      >
        <View className="flex-1 justify-end bg-black/60">
          <TouchableOpacity
            className="flex-1"
            activeOpacity={1}
            onPress={() => setSelectedTransaction(null)}
          />
          <View
            className="rounded-t-[32px] bg-surface px-8 pt-6 shadow-2xl"
            style={{ paddingBottom: Math.max(insets.bottom + 20, 40) }}
          >
            {/* Tracinho de puxar */}
            <View className="mb-6 h-1.5 w-12 self-center rounded-full bg-border" />

            {selectedTransaction && (
              <View>
                {/* Header: Ícone e Categoria */}
                <View className="mb-6 flex-row items-center justify-center">
                  <View
                    className="mr-3 h-12 w-12 items-center justify-center rounded-full border"
                    style={{
                      backgroundColor: selectedTransaction.categoryColor
                        ? `${selectedTransaction.categoryColor}15`
                        : colors.border,
                      borderColor: selectedTransaction.categoryColor
                        ? `${selectedTransaction.categoryColor}30`
                        : colors.border,
                    }}
                  >
                    <Feather
                      name={
                        (selectedTransaction.categoryIcon as any) ||
                        (selectedTransaction.type === "INCOME"
                          ? "arrow-up-circle"
                          : "arrow-down-circle")
                      }
                      size={22}
                      color={
                        selectedTransaction.categoryColor || colors.textMuted
                      }
                    />
                  </View>
                  <Text className="text-[16px] font-bold uppercase tracking-wider text-text-muted">
                    {selectedTransaction.categoryName ||
                      (selectedTransaction.type === "INCOME"
                        ? "Receita"
                        : "Despesa")}
                  </Text>
                </View>

                {/* Valor */}
                <View className="mb-8 items-center border-b border-border pb-8">
                  <Text
                    className={`text-[36px] font-extrabold tracking-tight ${selectedTransaction.type === "EXPENSE" ? "text-danger" : "text-primary"}`}
                  >
                    {selectedTransaction.type === "EXPENSE" ? "-" : "+"} R${" "}
                    {formatCurrency(selectedTransaction.amount)}
                  </Text>

                  {/* Se foi inserido em outra moeda (ex: USD) */}
                  {selectedTransaction.originalCurrency &&
                    selectedTransaction.originalCurrency !== "BRL" && (
                      <Text className="mt-1 font-medium text-text-muted">
                        Valor original: {selectedTransaction.originalAmount}{" "}
                        {selectedTransaction.originalCurrency}
                      </Text>
                    )}
                </View>

                {/* Detalhes Textuais */}
                <View className="mb-8 gap-6">
                  <View>
                    <Text className="mb-1 text-[12px] font-bold uppercase tracking-[1px] text-text-muted">
                      Descrição
                    </Text>
                    {/* numberOfLines={0} revela todo o texto sem cortar */}
                    <Text
                      className="text-[18px] font-bold text-text-main"
                      numberOfLines={0}
                    >
                      {selectedTransaction.description}
                    </Text>
                  </View>

                  <View>
                    <Text className="mb-1 text-[12px] font-bold uppercase tracking-[1px] text-text-muted">
                      Data e Hora
                    </Text>
                    <Text className="text-[15px] font-medium capitalize text-text-main">
                      {formatDetailedDate(selectedTransaction.date)}
                    </Text>
                  </View>

                  {/* Informação extra se a conta foi dividida */}
                  {selectedTransaction.type === "EXPENSE" &&
                    selectedTransaction.splitWithCount &&
                    selectedTransaction.splitWithCount > 1 && (
                      <View className="bg-primary/10 border-primary/20 flex-row items-center rounded-2xl border p-4">
                        <Feather
                          name="users"
                          size={20}
                          color={colors.primary}
                          className="mr-3"
                        />
                        <View>
                          <Text className="font-bold text-primary">
                            Conta Dividida
                          </Text>
                          <Text className="text-primary/80 text-[12px]">
                            Dividido com mais{" "}
                            {selectedTransaction.splitWithCount - 1} pessoa(s).
                          </Text>
                        </View>
                      </View>
                    )}
                </View>

                {/* Botões de Ação */}
                <View className="mt-2 flex-row gap-4">
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setSelectedTransaction(null)}
                    className="h-14 flex-1 items-center justify-center rounded-2xl border border-border bg-surface"
                  >
                    <Text className="font-bold text-text-main">Fechar</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => {
                      setTransactionToDelete(selectedTransaction);
                    }}
                    className="bg-danger/10 border-danger/20 h-14 flex-1 flex-row items-center justify-center rounded-2xl border"
                  >
                    <Feather
                      name="trash-2"
                      size={18}
                      color={colors.danger}
                      className="mr-2"
                    />
                    <Text className="font-bold text-danger">Apagar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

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
