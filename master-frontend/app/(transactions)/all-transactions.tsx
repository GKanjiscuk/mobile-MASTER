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
import { CustomAlert } from "../../components/ui/CustomAlert";
import { Transaction, TransactionCard } from "../../components/ui/TransactionCard";
import { useThemeColors } from "../../hooks/use-theme-colors";
import { getStyles } from "../../styles/all-transactions.styles"; // ✅ CSS EXTERNO IMPORTADO

export default function AllTransactionsScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const styles = useMemo(() => getStyles(colors), [colors]); // ✅ ESTILOS APLICADOS

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [transactionToDelete, setTransactionToDelete] = useState<Transaction | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);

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
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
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
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          {/* ✅ Correção: Usando colors.textMain para suportar Dark Mode */}
          <Feather name="chevron-left" size={20} color={colors.textMain} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          Histórico Completo
        </Text>
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchBox}>
          <Feather name="search" size={18} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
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
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <TransactionCard
              item={item}
              isBalanceVisible={true}
              onLongPress={() => setTransactionToDelete(item)}
              onPress={() => setSelectedTransaction(item)} 
            />
          )}
          renderSectionHeader={({ section: { title } }) => (
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionHeaderText}>
                {formatSectionDate(title)}
              </Text>
              <View style={styles.sectionHeaderLine} />
            </View>
          )}
          ListEmptyComponent={() => (
            <View style={styles.emptyContainer}>
              <Feather name="search" size={48} color={colors.border} />
              <Text style={styles.emptyText}>
                {searchQuery
                  ? `Nenhum resultado para "${searchQuery}"`
                  : "Nenhuma transação encontrada."}
              </Text>
            </View>
          )}
        />
      )}

      {/* MODAL DE DETALHES DA TRANSAÇÃO */}
      <Modal
        visible={!!selectedTransaction}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedTransaction(null)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setSelectedTransaction(null)}
          />
          <View
            style={[styles.modalContent, { paddingBottom: Math.max(insets.bottom + 20, 40) }]}
          >
            <View style={styles.modalDragIndicator} />

            {selectedTransaction && (
              <View>
                {/* Header: Ícone e Categoria */}
                <View style={styles.modalCatHeader}>
                  <View
                    style={[
                      styles.modalCatIconWrapper,
                      {
                        backgroundColor: selectedTransaction.categoryColor
                          ? `${selectedTransaction.categoryColor}15`
                          : colors.border,
                        borderColor: selectedTransaction.categoryColor
                          ? `${selectedTransaction.categoryColor}30`
                          : colors.border,
                      }
                    ]}
                  >
                    <Feather
                      name={(selectedTransaction.categoryIcon as any) || (selectedTransaction.type === "INCOME" ? "arrow-up-circle" : "arrow-down-circle")}
                      size={22}
                      color={selectedTransaction.categoryColor || colors.textMuted}
                    />
                  </View>
                  <Text style={styles.modalCatName}>
                    {selectedTransaction.categoryName || (selectedTransaction.type === "INCOME" ? "Receita" : "Despesa")}
                  </Text>
                </View>

                {/* Valor */}
                <View style={styles.modalValueContainer}>
                  <Text
                    style={[styles.modalValue, { color: selectedTransaction.type === "EXPENSE" ? colors.danger : colors.primary }]}
                  >
                    {selectedTransaction.type === "EXPENSE" ? "-" : "+"} R${" "}
                    {formatCurrency(selectedTransaction.amount)}
                  </Text>

                  {selectedTransaction.originalCurrency && selectedTransaction.originalCurrency !== "BRL" && (
                    <Text style={styles.modalOriginalValue}>
                      Valor original: {selectedTransaction.originalAmount} {selectedTransaction.originalCurrency}
                    </Text>
                  )}
                </View>

                {/* Detalhes Textuais */}
                <View style={styles.modalDetailsList}>
                  <View>
                    <Text style={styles.modalDetailLabel}>Descrição</Text>
                    <Text style={styles.modalDetailText} numberOfLines={0}>
                      {selectedTransaction.description}
                    </Text>
                  </View>

                  <View>
                    <Text style={styles.modalDetailLabel}>Data e Hora</Text>
                    <Text style={styles.modalDateText}>
                      {formatDetailedDate(selectedTransaction.date)}
                    </Text>
                  </View>

                  {/* Informação extra se a conta foi dividida */}
                  {selectedTransaction.type === "EXPENSE" && selectedTransaction.splitWithCount && selectedTransaction.splitWithCount > 1 && (
                    <View style={styles.splitBadge}>
                      <Feather name="users" size={20} color={colors.primary} style={{ marginRight: 12 }} />
                      <View>
                        <Text style={styles.splitBadgeTitle}>Conta Dividida</Text>
                        <Text style={styles.splitBadgeDesc}>
                          Dividido com mais {selectedTransaction.splitWithCount - 1} pessoa(s).
                        </Text>
                      </View>
                    </View>
                  )}
                </View>

                {/* Botões de Ação */}
                <View style={styles.modalActionsRow}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setSelectedTransaction(null)}
                    style={styles.btnSecondary}
                  >
                    <Text style={styles.btnSecondaryText}>Fechar</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setTransactionToDelete(selectedTransaction)}
                    style={styles.btnDanger}
                  >
                    <Feather name="trash-2" size={18} color={colors.danger} style={{ marginRight: 8 }} />
                    <Text style={styles.btnDangerText}>Apagar</Text>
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