import React, { useState, useCallback } from "react";
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  KeyboardAvoidingView, 
  Platform, 
  ScrollView,
  ActivityIndicator,
  Vibration
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { CustomAlert } from "../components/ui/CustomAlert";
import { Input } from "../components/ui/Input"; 
import { apiFetch } from "@/services/api";

interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  isEssential: boolean;
  budgetLimit: number | null;
}

const MAIN_CURRENCIES = ["BRL", "USD", "EUR"];
const EXTRA_CURRENCIES = ["GBP", "JPY", "CAD", "AUD", "CHF", "ARS", "CNY"];

const CURRENCY_SYMBOLS: Record<string, string> = {
  BRL: "R$", USD: "US$", EUR: "€", GBP: "£", JPY: "¥", 
  CAD: "C$", AUD: "A$", CHF: "Fr", ARS: "ARS$", CNY: "¥"
};

export default function NewTransactionScreen() {
  const insets = useSafeAreaInsets();
  
  const [type, setType] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  
  const [currency, setCurrency] = useState("BRL");
  const [showExtraCurrencies, setShowExtraCurrencies] = useState(false);
  const [fetchingCurrencyCode, setFetchingCurrencyCode] = useState<string | null>(null);
  
  const [ratesCache, setRatesCache] = useState<Record<string, number>>({
    BRL: 1
  });

  const [amountStr, setAmountStr] = useState("0,00");
  const [description, setDescription] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  
  const [confirmDeleteConfig, setConfirmDeleteConfig] = useState<{
    visible: boolean;
    categoryId: string | null;
    categoryName: string;
  }>({
    visible: false,
    categoryId: null,
    categoryName: "",
  });
  
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  
  const [alertConfig, setAlertConfig] = useState({
    visible: false, title: "", message: "", type: "error" as "success" | "error" | "warning", onClose: () => {}
  });

  const showAlert = (title: string, message: string, alertType: "success" | "error" | "warning", onClose = () => setAlertConfig(prev => ({ ...prev, visible: false }))) => {
    setAlertConfig({ visible: true, title, message, type: alertType, onClose });
  };

  useFocusEffect(
    useCallback(() => {
      fetchCategories();
    }, [])
  );

  const fetchCategories = async () => {
    try {
      const response = await apiFetch("/categories", { method: "GET" });
      if (!response.ok) throw new Error("Falha ao buscar categorias");
      const data = await response.json();
      setCategories(data);
    } catch (error) {
      if (error instanceof Error && error.message !== "Sessão expirada") {
        console.error(error);
        showAlert("Erro", "Não foi possível carregar as categorias.", "error");
      }
    } finally {
      setIsLoadingCategories(false);
    }
  };

  const handleDeleteCategory = (categoryId: string, categoryName: string) => {
    setConfirmDeleteConfig({ visible: true, categoryId, categoryName });
  };

  const executeDeleteCategory = async () => {
    const { categoryId } = confirmDeleteConfig;
    if (!categoryId) return;
    setConfirmDeleteConfig(prev => ({ ...prev, visible: false }));

    try {
      setIsLoadingCategories(true);
      const response = await apiFetch(`/categories/${categoryId}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Erro ao excluir");

      await fetchCategories();
      if (selectedCategory === categoryId) setSelectedCategory(null);
    } catch (error) {
      showAlert("Erro", "Não foi possível excluir esta categoria.", "error");
    } finally {
      setIsLoadingCategories(false);
    }
  };

  const handleAmountChange = (text: string) => {
    const numericValue = text.replace(/\D/g, "");
    if (numericValue.length === 0) {
      setAmountStr("0,00");
      return;
    }
    const floatValue = parseInt(numericValue, 10) / 100;
    setAmountStr(floatValue.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  };
  
  const handleSelectCurrency = async (code: string) => {
    if (code === "BRL" || ratesCache[code]) {
      setCurrency(code);
      setShowExtraCurrencies(false);
      return;
    }

    setFetchingCurrencyCode(code);
    try {
      const response = await fetch(`https://economia.awesomeapi.com.br/json/last/${code}-BRL`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'Mozilla/5.0 (ReactNative)',
          'Cache-Control': 'no-cache'
        }
      });

      if (!response.ok) {
        throw new Error(`Status: ${response.status}`);
      }

      const data = await response.json();
      const rateKey = `${code}BRL`; 

      if (data[rateKey] && data[rateKey].ask) {
        const fetchedRate = parseFloat(data[rateKey].ask);
        setRatesCache(prev => ({ ...prev, [code]: fetchedRate }));
        setCurrency(code);
        setShowExtraCurrencies(false);
      } else {
        throw new Error("Formato de resposta inválido");
      }
    } catch (error) {
      console.error("Erro na conversão:", error);
      
      const fallbackRates: Record<string, number> = {
        USD: 5.15, EUR: 5.50, GBP: 6.45, JPY: 0.033, CAD: 3.75, AUD: 3.35, CHF: 5.60, ARS: 0.005, CNY: 0.71
      };

      if (fallbackRates[code]) {
        setRatesCache(prev => ({ ...prev, [code]: fallbackRates[code] }));
        setCurrency(code);
        setShowExtraCurrencies(false);
        showAlert("Aviso", `Usando cotação de cache para ${code} (API temporariamente indisponível).`, "warning");
      } else {
        showAlert("Erro", `Não foi possível obter a cotação para ${code}.`, "error");
      }
    } finally {
      setFetchingCurrencyCode(null);
    }
  };

  const handleSave = async () => {
    const numericAmountOriginal = parseFloat(amountStr.replace(/\./g, "").replace(",", "."));
    
    if (numericAmountOriginal <= 0) return showAlert("Aviso", "O valor da transação deve ser maior que zero.", "warning");
    if (!description.trim()) return showAlert("Aviso", "Por favor, adicione uma descrição.", "warning");
    if (!selectedCategory) return showAlert("Aviso", "Por favor, selecione uma categoria.", "warning");

    setIsLoading(true);

    try {
      const token = await SecureStore.getItemAsync("master_jwt_token");
      const API_URL = process.env.EXPO_PUBLIC_API_URL;

      const rate = ratesCache[currency] || 1;
      const finalBrlAmount = numericAmountOriginal * rate;

      const payload = {
        type: type,
        amount: finalBrlAmount,
        description: description.trim(),
        date: new Date().toISOString(),
        categoryId: selectedCategory,
        splitWithCount: 1,
        ...(currency !== "BRL" && {
          originalCurrency: currency,
          originalAmount: numericAmountOriginal
        })
      };

      const response = await fetch(`${API_URL}/transactions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) throw new Error("Erro ao salvar transação");

      
      
      if (type === "EXPENSE") {
        const incomeStr = await SecureStore.getItemAsync("master_user_income");
        const income = incomeStr ? parseFloat(incomeStr) : 0;
        const categoryData = categories.find(c => c.id === selectedCategory);

        if (income > 0 && categoryData) {
          const txResponse = await apiFetch("/transactions", { method: "GET" });
          
          if (txResponse.ok) {
            const allTx = await txResponse.json();
            
            let spentInBucket = 0;
            const currentDate = new Date();
            const isInvestment = categoryData.name.toLowerCase().includes("investimento");
            const isEssential = categoryData.isEssential && !isInvestment;

            allTx.forEach((tx: any) => {
              const txDate = new Date(tx.date);
              if (tx.type === "EXPENSE" && txDate.getMonth() === currentDate.getMonth() && txDate.getFullYear() === currentDate.getFullYear()) {
                const txIsInv = tx.categoryName && tx.categoryName.toLowerCase().includes("investimento");
                const txIsEss = tx.categoryIsEssential && !txIsInv;

                if (isInvestment && txIsInv) spentInBucket += tx.amount;
                else if (isEssential && txIsEss) spentInBucket += tx.amount;
                else if (!isEssential && !isInvestment && !txIsEss && !txIsInv) spentInBucket += tx.amount;
              }
            });

            const limit = isInvestment ? (income * 0.20) : isEssential ? (income * 0.50) : (income * 0.30);
            const percentSpent = limit > 0 ? (spentInBucket / limit) * 100 : 0;

            if (spentInBucket > limit) {
              Vibration.vibrate([0, 400, 200, 400]); 
              
              return showAlert("Limite Ultrapassado!", `Esta transação fez com que você ultrapassasse o limite de 100% da regra para este orçamento.`, "error", () => {
                setAlertConfig(prev => ({ ...prev, visible: false }));
                router.back();
              });
            } else if (percentSpent >= 80) {
              Vibration.vibrate([0, 250]); 
              return showAlert("Atenção ao Orçamento", `Cuidado! Você já consumiu ${percentSpent.toFixed(1)}% do seu limite disponível para esta categoria neste mês.`, "warning", () => {
                setAlertConfig(prev => ({ ...prev, visible: false }));
                router.back();
              });
            }
          }
        }
      }
      
      

      showAlert("Sucesso", "Transação registrada com sucesso.", "success", () => {
        setAlertConfig(prev => ({ ...prev, visible: false }));
        router.back();
      });

    } catch (error) {
      showAlert("Erro", "Não foi possível conectar ao servidor.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const currentNumericValue = parseFloat(amountStr.replace(/\./g, "").replace(",", "."));
  const activeRate = ratesCache[currency] || 1;
  const estimatedBrl = (currentNumericValue * activeRate).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const currencySymbol = CURRENCY_SYMBOLS[currency] || currency;

  return (
    <View style={{ flex: 1, backgroundColor: "#0D0D0D", paddingTop: insets.top }}>
      
      <View className="flex-row items-center justify-between px-6 py-4">
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 bg-[#1C1C1E] border border-[#2C2C2E] rounded-full items-center justify-center">
          <Feather name="x" size={20} color="#E5E5EA" />
        </TouchableOpacity>
        <Text className="text-[#E5E5EA] text-[16px] font-bold">Nova Transação</Text>
        <View className="w-10" /> 
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1">
        <ScrollView contentContainerClassName="px-6 pb-8" showsVerticalScrollIndicator={false}>
          
          <View className="flex-row bg-[#1C1C1E] rounded-2xl p-1 mb-6 border border-[#2C2C2E]">
            <TouchableOpacity onPress={() => setType("EXPENSE")} className={`flex-1 py-3 rounded-xl items-center ${type === "EXPENSE" ? "bg-[#FF453A]/20" : ""}`}>
              <Text className={`text-[14px] font-bold ${type === "EXPENSE" ? "text-[#FF453A]" : "text-[#636366]"}`}>Despesa</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setType("INCOME")} className={`flex-1 py-3 rounded-xl items-center ${type === "INCOME" ? "bg-[#00D6BA]/20" : ""}`}>
              <Text className={`text-[14px] font-bold ${type === "INCOME" ? "text-[#00D6BA]" : "text-[#636366]"}`}>Receita</Text>
            </TouchableOpacity>
          </View>

          <View className="mb-6">
            <View className="flex-row justify-center flex-wrap gap-2">
              {MAIN_CURRENCIES.map((curr) => (
                <TouchableOpacity
                  key={curr}
                  onPress={() => handleSelectCurrency(curr)}
                  disabled={fetchingCurrencyCode === curr}
                  className={`px-4 py-2 rounded-full border flex-row items-center justify-center ${
                    currency === curr && !EXTRA_CURRENCIES.includes(currency) ? "border-[#00D6BA] bg-[#00D6BA]/10" : "border-[#2C2C2E] bg-[#1C1C1E]"
                  }`}
                >
                  {fetchingCurrencyCode === curr ? (
                    <ActivityIndicator size="small" color="#00D6BA" />
                  ) : (
                    <Text className={`text-[12px] font-bold ${currency === curr && !EXTRA_CURRENCIES.includes(currency) ? "text-[#00D6BA]" : "text-[#636366]"}`}>
                      {curr}
                    </Text>
                  )}
                </TouchableOpacity>
              ))}
              
              <TouchableOpacity
                onPress={() => setShowExtraCurrencies(!showExtraCurrencies)}
                className={`px-4 py-2 rounded-full border flex-row items-center gap-1 ${
                  EXTRA_CURRENCIES.includes(currency) || showExtraCurrencies
                    ? "border-[#00D6BA] bg-[#00D6BA]/10" 
                    : "border-[#2C2C2E] bg-[#1C1C1E]"
                }`}
              >
                <Text className={`text-[12px] font-bold ${
                  EXTRA_CURRENCIES.includes(currency) || showExtraCurrencies ? "text-[#00D6BA]" : "text-[#636366]"
                }`}>
                  {EXTRA_CURRENCIES.includes(currency) ? currency : "MAIS"}
                </Text>
                <Feather name={showExtraCurrencies ? "chevron-up" : "chevron-down"} size={14} color={EXTRA_CURRENCIES.includes(currency) || showExtraCurrencies ? "#00D6BA" : "#636366"} />
              </TouchableOpacity>
            </View>

            {showExtraCurrencies && (
              <View className="mt-3 flex-row flex-wrap justify-center gap-2 p-3 bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl">
                {EXTRA_CURRENCIES.map((curr) => (
                  <TouchableOpacity
                    key={curr}
                    onPress={() => handleSelectCurrency(curr)}
                    disabled={fetchingCurrencyCode === curr}
                    className={`px-3 py-1.5 rounded-full border w-[70px] items-center justify-center ${
                      currency === curr ? "border-[#00D6BA] bg-[#0D0D0D]" : "border-[#2C2C2E] bg-[#0D0D0D]"
                    }`}
                  >
                    {fetchingCurrencyCode === curr ? (
                      <ActivityIndicator size="small" color="#00D6BA" />
                    ) : (
                      <Text className={`text-[11px] font-bold ${currency === curr ? "text-[#00D6BA]" : "text-[#E5E5EA]"}`}>
                        {curr}
                      </Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          <View className="items-center mb-10">
            <Text className="text-[#636366] text-[12px] font-bold tracking-[1.5px] mb-2 uppercase">
              VALOR {currency !== "BRL" && `EM ${currency}`}
            </Text>
            <View className="flex-row items-center justify-center w-full px-4">
              <Text 
                className={`text-[24px] font-bold mr-2 ${type === "EXPENSE" ? "text-[#FF453A]" : "text-[#00D6BA]"}`}
                numberOfLines={1}
              >
                {currencySymbol}
              </Text>
              <TextInput
                value={amountStr}
                onChangeText={handleAmountChange}
                keyboardType="numeric"
                className={`text-[48px] font-extrabold tracking-tight ${type === "EXPENSE" ? "text-[#FF453A]" : "text-[#00D6BA]"}`}
                maxLength={10}
              />
            </View>
            
            {currency !== "BRL" && (
              <Text className="mt-2 text-[#636366] text-[13px] font-medium">
                ≈ R$ {estimatedBrl} (Câmbio: {activeRate.toFixed(2)})
              </Text>
            )}
          </View>

          <Input label="Descrição" iconName="edit-2" placeholder="Ex: Almoço no shopping" value={description} onChangeText={setDescription} />

          <View className="mb-10 mt-2">
            <Text className="text-[#636366] text-[10px] font-semibold tracking-[1px] mb-3 uppercase">CATEGORIA</Text>
            
            {isLoadingCategories ? (
              <ActivityIndicator color="#00D6BA" style={{ marginTop: 20 }} />
            ) : (
              <View className="flex-row flex-wrap gap-3">
                
                <TouchableOpacity
                  onPress={() => router.push('/new-category')}
                  className="flex-row items-center px-4 py-3 rounded-2xl border border-dashed border-[#636366] bg-[#1C1C1E]/50"
                >
                  <Feather name="plus" size={16} color="#00D6BA" />
                  <Text className="ml-2 text-[13px] font-bold text-[#00D6BA]">Nova</Text>
                </TouchableOpacity>

                {categories.map((cat) => {
                  const isSelected = selectedCategory === cat.id;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      onPress={() => setSelectedCategory(cat.id)}
                      onLongPress={() => handleDeleteCategory(cat.id, cat.name)} 
                      delayLongPress={500} 
                      className={`flex-row items-center px-4 py-3 rounded-2xl border ${
                        isSelected ? "border-[#E5E5EA] bg-[#2C2C2E]" : "border-[#2C2C2E] bg-[#1C1C1E]"
                      }`}
                    >
                      <Feather name={cat.icon as any} size={16} color={cat.color} />
                      <Text className={`ml-2 text-[13px] font-bold ${isSelected ? "text-[#E5E5EA]" : "text-[#636366]"}`}>
                        {cat.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          <TouchableOpacity
            onPress={handleSave} disabled={isLoading} activeOpacity={0.8}
            className={`h-14 rounded-2xl items-center justify-center shadow-lg ${isLoading ? "bg-[#00D6BA]/50" : "bg-[#00D6BA]"}`}
          >
            {isLoading ? <ActivityIndicator color="#0D0D0D" /> : <Text className="text-[#0D0D0D] text-[16px] font-bold tracking-[0.5px]">Registrar Transação</Text>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
      
      <CustomAlert 
        visible={alertConfig.visible} 
        title={alertConfig.title} 
        message={alertConfig.message} 
        type={alertConfig.type} 
        onClose={alertConfig.onClose} 
      />

      <CustomAlert 
        visible={confirmDeleteConfig.visible}
        title="Excluir Categoria"
        message={`Tem a certeza que deseja remover "${confirmDeleteConfig.categoryName}"? As suas transações antigas serão mantidas.`}
        type={"confirm" as any}
        confirmText="Excluir"
        onClose={() => setConfirmDeleteConfig(prev => ({ ...prev, visible: false }))}
        onConfirm={executeDeleteCategory}
      />
    </View>
  );
}