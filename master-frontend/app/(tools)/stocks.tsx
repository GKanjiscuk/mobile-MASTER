import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Keyboard, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { GestureHandlerRootView, TouchableOpacity as GHTouchableOpacity, Swipeable } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { apiFetch } from "@/services/api";
import { CustomAlert } from "../../components/ui/CustomAlert";
import { useThemeColors } from "../../hooks/use-theme-colors";

// Importação da folha de estilos limpa
import { getStyles } from "../../styles/stocks.styles";

interface StockResponse {
  ticker: string;
  currentPrice: number;
  percentageChange: number;
  currency: string;
}

interface StockSuggestion {
  ticker: string;
  name: string;
}

export default function StocksScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();

  // O estilos agora só recebem as colors (o erro vermelho na linha 32 desapareceu!)
  const styles = useMemo(() => getStyles(colors), [colors]);

  const [portfolio, setPortfolio] = useState<StockResponse[]>([]);
  const [isLoadingPortfolio, setIsLoadingPortfolio] = useState(true);
  
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<StockSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean; title: string; message: string; type: "success" | "error" | "warning";
  }>({ visible: false, title: "", message: "", type: "error" });

  const showAlert = useCallback((title: string, message: string, type: "success" | "error" | "warning") => {
    setAlertConfig({ visible: true, title, message, type });
  }, []);

  const fetchPortfolio = useCallback(async () => {
    try {
      setIsLoadingPortfolio(true);
      const response = await apiFetch("/stocks", { method: "GET" });
      if (response.ok) {
        setPortfolio(await response.json());
      }
    } catch {
      showAlert("Erro", "Não foi possível carregar sua carteira.", "error");
    } finally {
      setIsLoadingPortfolio(false);
    }
  }, [showAlert]);

  useFocusEffect(
    useCallback(() => {
      fetchPortfolio();
    }, [fetchPortfolio])
  );

  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (searchQuery.trim().length >= 2) {
        setIsSearching(true);
        setShowSuggestions(true);
        try {
          const response = await apiFetch(`/stocks/search?q=${searchQuery.trim()}`, { method: "GET" });
          if (response.ok) {
            setSuggestions(await response.json());
          }
        } catch {
          setSuggestions([]);
        } finally {
          setIsSearching(false);
        }
      } else {
        setSuggestions([]);
        setShowSuggestions(false);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  const addFavoriteStock = async (ticker: string) => {
    Keyboard.dismiss();
    setSearchQuery("");
    setShowSuggestions(false);
    setIsLoadingPortfolio(true);

    try {
      const response = await apiFetch("/stocks", {
        method: "POST",
        body: JSON.stringify({ ticker }),
      });

      if (response.ok) {
        await fetchPortfolio();
        showAlert("Sucesso", `${ticker} adicionada à sua carteira!`, "success");
      } else {
        const errorData = await response.json();
        showAlert("Ops", errorData.message || "Ação já adicionada ou inválida.", "warning");
        setIsLoadingPortfolio(false);
      }
    } catch {
      showAlert("Erro", "Falha ao conectar com o servidor.", "error");
      setIsLoadingPortfolio(false);
    }
  };

  const removeFavoriteStock = async (ticker: string) => {
    try {
      setPortfolio((prev) => prev.filter((s) => s.ticker !== ticker));
      await apiFetch(`/stocks/${ticker}`, { method: "DELETE" });
    } catch {
      fetchPortfolio(); 
      showAlert("Erro", "Não foi possível remover a ação.", "error");
    }
  };

  const formatCurrency = (value: number, currency: string) => {
    const symbol = currency === "USD" ? "US$ " : "R$ ";
    return `${symbol}${value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const renderRightActions = (ticker: string) => {
    return (
      <View style={styles.deleteActionContainer}>
        <GHTouchableOpacity 
          onPress={() => removeFavoriteStock(ticker)}
          style={styles.deleteActionBtn}
        >
          <Feather name="trash-2" size={24} color="#FFF" />
        </GHTouchableOpacity>
      </View>
    );
  };

  return (
    <GestureHandlerRootView style={styles.root}>
      {/* insets.top passado diretamente no estilo inline */}
      <View style={[styles.container, { paddingTop: insets.top }]}>
        
        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Feather name="arrow-left" size={20} color={colors.textMain} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Mercado Financeiro</Text>
        </View>

        {/* BARRA DE BUSCA */}
        <View style={styles.searchSection}>
          <View style={styles.searchInputWrapper}>
            <Feather name="search" size={20} color={colors.textMuted} style={styles.searchIcon} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Buscar ação (ex: PETR4, AAPL)" 
              placeholderTextColor={colors.textMuted}
              style={styles.searchInput}
              autoCapitalize="characters"
              autoCorrect={false}
            />
            {isSearching && <ActivityIndicator size="small" color={colors.primary} />}
            {searchQuery.length > 0 && !isSearching && (
              <TouchableOpacity onPress={() => { setSearchQuery(""); setShowSuggestions(false); }} style={styles.clearButton}>
                <Feather name="x-circle" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {/* DROPDOWN DE SUGESTÕES */}
          {showSuggestions && (
            <View style={styles.suggestionsDropdown}>
              <ScrollView keyboardShouldPersistTaps="handled">
                {suggestions.length > 0 ? (
                  suggestions.map((item, index) => (
                    <TouchableOpacity
                      key={`${item.ticker}-${index}`}
                      onPress={() => addFavoriteStock(item.ticker)}
                      style={styles.suggestionItem}
                    >
                      <View style={styles.suggestionTextWrapper}>
                        <Text style={styles.suggestionTicker}>{item.ticker}</Text>
                        <Text style={styles.suggestionName} numberOfLines={1}>{item.name}</Text>
                      </View>
                      <Feather name="plus-circle" size={20} color={colors.primary} />
                    </TouchableOpacity>
                  ))
                ) : (
                  !isSearching && (
                    <View style={styles.emptySuggestions}>
                      <Text style={styles.emptySuggestionsText}>Nenhum resultado encontrado.</Text>
                    </View>
                  )
                )}
              </ScrollView>
            </View>
          )}
        </View>

        {/* LISTA DA CARTEIRA */}
        <ScrollView 
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.listTitle}>Sua Carteira</Text>

          {isLoadingPortfolio ? (
            <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
          ) : portfolio.length === 0 ? (
            <View style={styles.emptyWallet}>
              <View style={styles.emptyWalletIconWrapper}>
                <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.primary, opacity: 0.15 }]} />
                <Feather name="trending-up" size={28} color={colors.primary} />
              </View>
              <Text style={styles.emptyWalletTitle}>Carteira Vazia</Text>
              <Text style={styles.emptyWalletDesc}>
                Use a barra de busca acima para encontrar e favoritar as ações que deseja acompanhar em tempo real.
              </Text>
            </View>
          ) : (
            portfolio.map((stock) => {
              const isPositive = stock.percentageChange >= 0;
              const isInvalid = stock.currency === "ERR" || stock.currency === "INVALID";

              return (
                <Swipeable 
                  key={stock.ticker} 
                  renderRightActions={() => renderRightActions(stock.ticker)}
                  overshootRight={true} 
                  onSwipeableOpen={(direction) => {
                    if (direction === "right") {
                      removeFavoriteStock(stock.ticker);
                    }
                  }}
                >
                  <View style={styles.stockCard}>
                    <View style={styles.stockCardLeft}>
                      <View style={styles.stockIconWrapper}>
                        <Feather name="activity" size={20} color={colors.textMain} />
                      </View>
                      <View>
                        <Text style={styles.stockTicker}>{stock.ticker}</Text>
                        {isInvalid ? (
                          <Text style={styles.stockStatusInvalid}>Indisponível</Text>
                        ) : (
                          <Text style={styles.stockStatus}>Mercado à vista</Text>
                        )}
                      </View>
                    </View>

                    {!isInvalid && (
                      <View style={styles.stockCardRight}>
                        <Text style={styles.stockPrice}>
                          {formatCurrency(stock.currentPrice, stock.currency)}
                        </Text>
                        
                        <View style={styles.badgeContainer}>
                          <View style={[StyleSheet.absoluteFill, { backgroundColor: isPositive ? colors.primary : colors.danger, opacity: 0.15 }]} />
                          <Feather name={isPositive ? "trending-up" : "trending-down"} size={12} color={isPositive ? colors.primary : colors.danger} />
                          <Text style={isPositive ? styles.badgeTextPositive : styles.badgeTextNegative}>
                            {isPositive ? '+' : ''}{stock.percentageChange.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}%
                          </Text>
                        </View>

                      </View>
                    )}
                  </View>
                </Swipeable>
              );
            })
          )}
        </ScrollView>

        <CustomAlert 
          visible={alertConfig.visible} 
          title={alertConfig.title} 
          message={alertConfig.message} 
          type={alertConfig.type} 
          onClose={() => setAlertConfig(prev => ({ ...prev, visible: false }))} 
        />
      </View>
    </GestureHandlerRootView>
  );
}