import React, { useState, useCallback, useEffect } from "react";
import { View, Text, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Vibration, Modal, Keyboard, Switch } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";
import QRCode from "react-native-qrcode-svg"; 
import * as Location from "expo-location";

import { CustomAlert } from "../components/ui/CustomAlert";
import { Input } from "../components/ui/Input"; 
import { apiFetch } from "@/services/api";
import { useThemeColors } from "../hooks/use-theme-colors"; 
import { generatePixPayload, detectAndSanitizePixKey, validatePixKey } from "../utils/pix"; 

interface Category { id: string; name: string; icon: string; color: string; isEssential: boolean; budgetLimit: number | null; }
interface Goal { id: string; title: string; icon: string; color: string; }

const MAIN_CURRENCIES = ["BRL", "USD", "EUR"];
const EXTRA_CURRENCIES = ["GBP", "JPY", "CAD", "AUD", "CHF", "ARS", "CNY"];
const CURRENCY_SYMBOLS: Record<string, string> = { BRL: "R$", USD: "US$", EUR: "€", GBP: "£", JPY: "¥", CAD: "C$", AUD: "A$", CHF: "Fr", ARS: "ARS$", CNY: "¥" };

export default function NewTransactionScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors(); 
  
  const [type, setType] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  const [currency, setCurrency] = useState("BRL");
  const [showExtraCurrencies, setShowExtraCurrencies] = useState(false);
  const [fetchingCurrencyCode, setFetchingCurrencyCode] = useState<string | null>(null);
  const [ratesCache, setRatesCache] = useState<Record<string, number>>({ BRL: 1 });
  const [amountStr, setAmountStr] = useState("0,00");
  const [description, setDescription] = useState("");
  
  const [splitWithCount, setSplitWithCount] = useState(1); 
  const [isRecurring, setIsRecurring] = useState(false); 
  
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedGoal, setSelectedGoal] = useState<string | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);

  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [alertConfig, setAlertConfig] = useState({ visible: false, title: "", message: "", type: "error" as "success" | "error" | "warning", onClose: () => {} });

  const [savedPixKey, setSavedPixKey] = useState<string | null>(null);
  const [showPixModal, setShowPixModal] = useState(false);
  const [pixModalStep, setPixModalStep] = useState<"ASK_KEY" | "SHOW_QR">("SHOW_QR");
  const [tempPixKeyInput, setTempPixKeyInput] = useState("");
  const [pixPayload, setPixPayload] = useState("");
  const [pixAmount, setPixAmount] = useState(0);
  const [pixKeyError, setPixKeyError] = useState<string | null>(null);

  const [autoSelected, setAutoSelected] = useState(false);

  // ESTADOS DE LOCALIZAÇÃO (RF19)
  const [locationName, setLocationName] = useState<string>("");
  const [travelCity, setTravelCity] = useState<string>("");
  const [isFetchingLocation, setIsFetchingLocation] = useState(false);
  const [locationHistory, setLocationHistory] = useState<Record<string, string>>({});

  // ESTADOS DO MODO VIAGEM (RF20)
  const [isTravelMode, setIsTravelMode] = useState(false);
  const [showTravelModal, setShowTravelModal] = useState(false);
  const [travelDestination, setTravelDestination] = useState("");
  const [tempTravelDestination, setTempTravelDestination] = useState("");

  useEffect(() => {
    const loadLocalData = async () => {
      const key = await SecureStore.getItemAsync("master_pix_key");
      if (key) setSavedPixKey(key);

      const historyStr = await AsyncStorage.getItem("master_location_history");
      if (historyStr) {
        setLocationHistory(JSON.parse(historyStr));
      }
    };
    loadLocalData();
  }, []);

  useEffect(() => {
    setSelectedCategory(null);
    setSelectedGoal(null);
    setSplitWithCount(1);
    setIsRecurring(false);
  }, [type]);

  const showAlert = (title: string, message: string, alertType: "success" | "error" | "warning", onClose = () => setAlertConfig(prev => ({ ...prev, visible: false }))) => {
    setAlertConfig({ visible: true, title, message, type: alertType, onClose });
  };

  useFocusEffect(useCallback(() => { 
    fetchFormData(); 
    // Removida a chamada automática do GPS para dar controle ao usuário
  }, []));

  const fetchLocationAndSuggest = async () => {
    setIsFetchingLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        showAlert("Permissão Negada", "Precisamos de acesso à localização para usar o GPS.", "warning");
        setIsFetchingLocation(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const geocode = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude
      });

      if (geocode && geocode.length > 0) {
        const place = geocode[0];
        
        // Formata "Rua X, 123" ou "Nome do Local"
        let currentLocName = place.street || place.name || "";
        if (place.street && place.name && place.name !== place.street && !place.name.includes(place.street)) {
           currentLocName = `${place.street}, ${place.name}`;
        }

        const currentCity = place.city || place.subregion || "";
        
        setLocationName(currentLocName);
        if (!isTravelMode) {
          setTravelCity(currentCity);
        }

        // Auto-sugestão do Histórico
        const historyStr = await AsyncStorage.getItem("master_location_history");
        if (historyStr) {
          const history = JSON.parse(historyStr);
          if (history[currentLocName]) {
             setSelectedCategory(history[currentLocName]);
             setAutoSelected(true);
             Vibration.vibrate([0, 50]); 
             setTimeout(() => setAutoSelected(false), 1500);
          }
        }
      }
    } catch (error) {
      showAlert("Erro de GPS", "Não foi possível capturar sua localização.", "error");
    } finally {
      setIsFetchingLocation(false);
    }
  };

  const fetchFormData = async () => {
    try {
      setIsLoadingData(true);
      const [catRes, goalRes] = await Promise.all([
        apiFetch("/categories", { method: "GET" }),
        apiFetch("/goals", { method: "GET" })
      ]);

      if (catRes.ok) setCategories(await catRes.json());
      if (goalRes.ok) setGoals(await goalRes.json());
    } catch (error) {
      if (error instanceof Error && error.message !== "Sessão expirada") showAlert("Erro", "Não foi possível carregar os dados.", "error");
    } finally { 
      setIsLoadingData(false); 
    }
  };

  const handleAmountChange = (text: string) => {
    const numericValue = text.replace(/\D/g, "");
    if (numericValue.length === 0) return setAmountStr("0,00");
    setAmountStr((parseInt(numericValue, 10) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  };
  
  const handleSelectCurrency = async (code: string) => {
    if (code === "BRL" || ratesCache[code]) { setCurrency(code); return setShowExtraCurrencies(false); }
    setFetchingCurrencyCode(code);
    try {
      const response = await fetch(`https://economia.awesomeapi.com.br/json/last/${code}-BRL`, { headers: { 'Accept': 'application/json', 'User-Agent': 'Mozilla/5.0 (ReactNative)', 'Cache-Control': 'no-cache' } });
      const data = await response.json();
      if (data[`${code}BRL`] && data[`${code}BRL`].ask) {
        setRatesCache(prev => ({ ...prev, [code]: parseFloat(data[`${code}BRL`].ask) }));
        setCurrency(code); setShowExtraCurrencies(false);
      }
    } catch (error) {
      const fallbackRates: Record<string, number> = { USD: 5.15, EUR: 5.50, GBP: 6.45, JPY: 0.033, CAD: 3.75, AUD: 3.35, CHF: 5.60, ARS: 0.005, CNY: 0.71 };
      if (fallbackRates[code]) {
        setRatesCache(prev => ({ ...prev, [code]: fallbackRates[code] }));
        setCurrency(code); setShowExtraCurrencies(false);
        showAlert("Aviso", `Usando cotação aproximada para ${code}.`, "warning");
      }
    } finally { setFetchingCurrencyCode(null); }
  };

  const triggerPixFlow = (valuePerPerson: number, targetKey: string | null) => {
    setPixAmount(valuePerPerson);
    if (!targetKey) {
      setPixModalStep("ASK_KEY");
      setShowPixModal(true);
    } else {
      const payloadStr = generatePixPayload(targetKey, "Giovanni Kanjiscuk", "Sao Jose dos Campos", valuePerPerson);
      setPixPayload(payloadStr);
      setPixModalStep("SHOW_QR");
      setShowPixModal(true);
    }
  };

  const handleSavePixKeyAndShowQR = async () => {
    const validation = validatePixKey(tempPixKeyInput);
    if (!validation.isValid) {
      setPixKeyError(validation.message);
      Vibration.vibrate(); 
      return; 
    }
    const cleanKey = detectAndSanitizePixKey(tempPixKeyInput);
    await SecureStore.setItemAsync("master_pix_key", cleanKey);
    setSavedPixKey(cleanKey);
    Keyboard.dismiss();
    triggerPixFlow(pixAmount, cleanKey);
  };

  const toggleTravelMode = () => {
    if (isTravelMode) {
      setIsTravelMode(false);
      setTravelDestination("");
    } else {
      setTempTravelDestination("");
      setShowTravelModal(true);
    }
  };

  const confirmTravelMode = () => {
    if (tempTravelDestination.trim().length > 0) {
      setTravelDestination(tempTravelDestination.trim());
      setIsTravelMode(true);
    } else {
      setIsTravelMode(false);
    }
    setShowTravelModal(false);
  };

  const handleSave = async () => {
    const numericAmountOriginal = parseFloat(amountStr.replace(/\./g, "").replace(",", "."));
    if (numericAmountOriginal <= 0) return showAlert("Aviso", "O valor deve ser maior que zero.", "warning");
    if (!description.trim()) return showAlert("Aviso", "Adicione uma descrição.", "warning");
    if (!selectedCategory) return showAlert("Aviso", "Selecione uma categoria.", "warning");

    setIsLoading(true);
    try {
      const rate = ratesCache[currency] || 1;
      
      const finalCity = isTravelMode ? travelDestination : travelCity.trim();
      const finalLocation = locationName.trim();

      const payload = {
        type, 
        amount: numericAmountOriginal * rate, 
        description: description.trim(), 
        date: new Date().toISOString(), 
        categoryId: selectedCategory, 
        splitWithCount, 
        isRecurring, 
        locationName: finalLocation || null, 
        travelCity: finalCity || null,     
        ...(currency !== "BRL" && { originalCurrency: currency, originalAmount: numericAmountOriginal }),
        ...(selectedGoal && { goalId: selectedGoal }) 
      };

      const response = await apiFetch("/transactions", { method: "POST", body: JSON.stringify(payload) });
      if (!response.ok) throw new Error("Erro ao salvar");

      if (finalLocation) {
        const updatedHistory = { ...locationHistory, [finalLocation]: selectedCategory };
        setLocationHistory(updatedHistory);
        await AsyncStorage.setItem("master_location_history", JSON.stringify(updatedHistory));
      }

      let exceededLimit = false;
      let limitMessage = "";
      let limitAlertType: "error" | "warning" = "warning";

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
              exceededLimit = true;
              limitMessage = "Você ultrapassou o limite do orçamento nesta categoria.";
              limitAlertType = "error";
              Vibration.vibrate([0, 400, 200, 400]); 
            } else if (percentSpent >= 80) { 
              exceededLimit = true;
              limitMessage = `Atenção: Você já consumiu ${percentSpent.toFixed(1)}% do limite.`;
              limitAlertType = "warning";
              Vibration.vibrate([0, 250]); 
            }
          }
        }
      }

      if (type === "EXPENSE" && splitWithCount > 1) {
        const valuePerPerson = (numericAmountOriginal * rate) / splitWithCount;
        if (exceededLimit) {
          showAlert("Orçamento", limitMessage, limitAlertType, () => {
            setAlertConfig(prev => ({ ...prev, visible: false }));
            triggerPixFlow(valuePerPerson, savedPixKey);
          });
        } else {
          triggerPixFlow(valuePerPerson, savedPixKey);
        }
      } else {
        if (exceededLimit) {
          showAlert("Orçamento", limitMessage, limitAlertType, () => { 
            setAlertConfig(prev => ({ ...prev, visible: false })); 
            router.back(); 
          });
        } else {
          showAlert("Sucesso", "Transação registrada com sucesso.", "success", () => { 
            setAlertConfig(prev => ({ ...prev, visible: false })); 
            router.back(); 
          });
        }
      }
    } catch (error) { 
      showAlert("Erro", "Não foi possível conectar ao servidor.", "error"); 
    } finally { 
      setIsLoading(false); 
    }
  };

  const activeRate = ratesCache[currency] || 1;
  const estimatedBrl = (parseFloat(amountStr.replace(/\./g, "").replace(",", ".")) * activeRate).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      
      {/* HEADER FIXO NO TOPO */}
      <View className="flex-row items-center justify-between px-6 py-4 bg-background z-10">
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 bg-surface border border-border rounded-full items-center justify-center shadow-sm">
          <Feather name="x" size={20} color={colors.textMain} />
        </TouchableOpacity>
        <Text className="text-text-main text-[16px] font-bold">Nova Transação</Text>
        <View className="w-10" /> 
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"} 
        className="flex-1"
        keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
      >
        <ScrollView 
          contentContainerClassName="px-6"
          contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 120 }}
          showsVerticalScrollIndicator={false} 
          keyboardShouldPersistTaps="handled"
        >
          <View className="flex-row bg-surface rounded-2xl p-1 mb-6 border border-border shadow-sm mt-2">
            <TouchableOpacity onPress={() => setType("EXPENSE")} className={`flex-1 py-3 rounded-xl items-center ${type === "EXPENSE" ? "bg-danger/10" : ""}`}><Text className={`text-[14px] font-bold ${type === "EXPENSE" ? "text-danger" : "text-text-muted"}`}>Despesa</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setType("INCOME")} className={`flex-1 py-3 rounded-xl items-center ${type === "INCOME" ? "bg-primary/20" : ""}`}><Text className={`text-[14px] font-bold ${type === "INCOME" ? "text-primary" : "text-text-muted"}`}>Receita</Text></TouchableOpacity>
          </View>

          {/* SELETOR DE MOEDAS */}
          <View className="mb-4">
            <View className="flex-row justify-center flex-wrap gap-2">
              {MAIN_CURRENCIES.map((curr) => (
                <TouchableOpacity
                  key={curr}
                  onPress={() => handleSelectCurrency(curr)}
                  disabled={fetchingCurrencyCode === curr}
                  className={`px-4 py-2 rounded-full border flex-row items-center justify-center ${
                    currency === curr && !EXTRA_CURRENCIES.includes(currency) ? "border-primary bg-primary/10" : "border-border bg-surface"
                  }`}
                >
                  {fetchingCurrencyCode === curr ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Text className={`text-[12px] font-bold ${currency === curr && !EXTRA_CURRENCIES.includes(currency) ? "text-primary" : "text-text-muted"}`}>
                      {curr}
                    </Text>
                  )}
                </TouchableOpacity>
              ))}
              
              <TouchableOpacity
                onPress={() => setShowExtraCurrencies(!showExtraCurrencies)}
                className={`px-4 py-2 rounded-full border flex-row items-center gap-1 ${
                  EXTRA_CURRENCIES.includes(currency) || showExtraCurrencies
                    ? "border-primary bg-primary/10" 
                    : "border-border bg-surface"
                }`}
              >
                <Text className={`text-[12px] font-bold ${
                  EXTRA_CURRENCIES.includes(currency) || showExtraCurrencies ? "text-primary" : "text-text-muted"
                }`}>
                  {EXTRA_CURRENCIES.includes(currency) ? currency : "MAIS"}
                </Text>
                <Feather name={showExtraCurrencies ? "chevron-up" : "chevron-down"} size={14} color={EXTRA_CURRENCIES.includes(currency) || showExtraCurrencies ? colors.primary : colors.textMuted} />
              </TouchableOpacity>
            </View>

            {showExtraCurrencies && (
              <View className="mt-3 flex-row flex-wrap justify-center gap-2 p-3 bg-surface border border-border rounded-2xl shadow-sm">
                {EXTRA_CURRENCIES.map((curr) => (
                  <TouchableOpacity
                    key={curr}
                    onPress={() => handleSelectCurrency(curr)}
                    disabled={fetchingCurrencyCode === curr}
                    className={`px-3 py-1.5 rounded-full border w-[70px] items-center justify-center ${
                      currency === curr ? "border-primary bg-primary/10" : "border-border bg-background"
                    }`}
                  >
                    {fetchingCurrencyCode === curr ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <Text className={`text-[11px] font-bold ${currency === curr ? "text-primary" : "text-text-main"}`}>
                        {curr}
                      </Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          <View className="items-center mb-8 mt-2">
            <Text className="text-text-muted text-[12px] font-bold tracking-[1.5px] mb-2 uppercase">VALOR {currency !== "BRL" && `EM ${currency}`}</Text>
            <View className="flex-row items-center justify-center w-full px-4">
              <Text className={`text-[24px] font-bold mr-2 ${type === "EXPENSE" ? "text-danger" : "text-primary"}`}>{CURRENCY_SYMBOLS[currency] || currency}</Text>
              <TextInput value={amountStr} onChangeText={handleAmountChange} keyboardType="numeric" className={`text-[48px] font-extrabold tracking-tight ${type === "EXPENSE" ? "text-danger" : "text-primary"}`} maxLength={10} />
            </View>
            {currency !== "BRL" && <Text className="mt-2 text-text-muted text-[13px] font-medium">≈ R$ {estimatedBrl} (Câmbio: {activeRate.toFixed(2)})</Text>}
          </View>

          {type === "EXPENSE" && (
            <View className="mb-6 flex-row items-center justify-between px-2">
              <View className="flex-row items-center">
                <View className="w-10 h-10 bg-primary/10 rounded-full items-center justify-center mr-3">
                  <Feather name="users" size={18} color={colors.primary} />
                </View>
                <View>
                  <Text className="text-text-main text-[14px] font-bold">Dividir Conta</Text>
                  {splitWithCount > 1 ? (
                    <Text className="text-primary text-[12px] font-bold">
                      R$ {((parseFloat(amountStr.replace(/\./g, "").replace(",", ".")) * activeRate) / splitWithCount).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} por pessoa
                    </Text>
                  ) : (
                    <Text className="text-text-muted text-[12px]">Apenas eu</Text>
                  )}
                </View>
              </View>

              <View className="flex-row items-center bg-surface border border-border rounded-full p-1 shadow-sm">
                <TouchableOpacity 
                  onPress={() => setSplitWithCount(Math.max(1, splitWithCount - 1))}
                  activeOpacity={0.7}
                  className="w-8 h-8 items-center justify-center rounded-full bg-background border border-border"
                >
                  <Feather name="minus" size={16} color={splitWithCount > 1 ? colors.textMain : colors.textMuted} />
                </TouchableOpacity>
                <Text className="text-text-main font-bold text-[16px] w-8 text-center">{splitWithCount}</Text>
                <TouchableOpacity 
                  onPress={() => setSplitWithCount(splitWithCount + 1)}
                  activeOpacity={0.7}
                  className="w-8 h-8 items-center justify-center rounded-full bg-background border border-border"
                >
                  <Feather name="plus" size={16} color={colors.textMain} />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {type === "EXPENSE" && (
            <View className="mb-6 flex-row items-center justify-between px-2 mt-2">
              <View className="flex-row items-center flex-1">
                <View className="w-10 h-10 bg-primary/10 rounded-full items-center justify-center mr-3">
                  <Feather name="refresh-cw" size={18} color={colors.primary} />
                </View>
                <View className="flex-1 pr-2">
                  <Text className="text-text-main text-[14px] font-bold">Assinatura / Fixo</Text>
                  <Text className="text-text-muted text-[11px]">Despesa repete mensalmente</Text>
                </View>
              </View>
              
              <TouchableOpacity 
                onPress={() => setIsRecurring(!isRecurring)}
                activeOpacity={0.8}
                className={`w-14 h-8 rounded-full justify-center px-1 ${isRecurring ? 'bg-primary' : 'bg-surface border border-border'}`}
              >
                <View className={`w-6 h-6 rounded-full shadow-sm ${isRecurring ? 'bg-white self-end' : 'bg-text-muted self-start'}`} />
              </TouchableOpacity>
            </View>
          )}

          <Input 
            label="Descrição" 
            iconName="edit-2" 
            placeholder="Ex: Almoço, Uber, Conta de Luz" 
            value={description} 
            onChangeText={(text) => setDescription(text)} 
          />

          {/* NOVA SESSÃO DE CONTEXTO E LOCALIZAÇÃO */}
          <View className="mb-6 bg-surface border border-border rounded-[24px] p-5 shadow-sm mt-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center">
                <View className={`w-10 h-10 rounded-full items-center justify-center mr-3 ${isTravelMode ? 'bg-primary/20' : 'bg-background border border-border'}`}>
                  <Feather name="map" size={18} color={isTravelMode ? colors.primary : colors.textMain} />
                </View>
                <View>
                  <Text className="text-text-main text-[15px] font-bold">Modo Viagem</Text>
                  {isTravelMode ? (
                    <Text className="text-primary text-[12px] font-bold">{travelDestination}</Text>
                  ) : (
                    <Text className="text-text-muted text-[11px]">Agrupar gastos na cidade</Text>
                  )}
                </View>
              </View>
              <Switch
                value={isTravelMode}
                onValueChange={toggleTravelMode}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#FFF"
              />
            </View>

            {/* SE MODO VIAGEM DESLIGADO, MOSTRA CAMPOS NORMAIS DE LOCALIZAÇÃO */}
            {!isTravelMode && (
              <View className="border-t border-border pt-4 mt-4">
                <Text className="text-text-muted text-[10px] font-bold uppercase tracking-wider mb-3">Localização (Opcional)</Text>
                
                <View className="flex-row items-center bg-background border border-border rounded-xl px-4 h-14 mb-3">
                  <Feather name="map-pin" size={16} color={colors.textMuted} className="mr-3" />
                  <TextInput
                    className="flex-1 text-text-main text-[14px] font-medium"
                    placeholder="Estabelecimento / Rua"
                    placeholderTextColor={colors.textMuted}
                    value={locationName}
                    onChangeText={setLocationName}
                  />
                  <TouchableOpacity onPress={fetchLocationAndSuggest} disabled={isFetchingLocation} className="p-2 ml-2 bg-primary/10 rounded-lg">
                    {isFetchingLocation ? <ActivityIndicator size="small" color={colors.primary}/> : <Text className="text-primary text-[10px] font-bold uppercase tracking-wide">Puxar GPS</Text>}
                  </TouchableOpacity>
                </View>

                <View className="flex-row items-center bg-background border border-border rounded-xl px-4 h-14">
                  <Feather name="globe" size={16} color={colors.textMuted} className="mr-3" />
                  <TextInput
                    className="flex-1 text-text-main text-[14px] font-medium"
                    placeholder="Nome da Cidade"
                    placeholderTextColor={colors.textMuted}
                    value={travelCity}
                    onChangeText={setTravelCity}
                  />
                </View>
              </View>
            )}
          </View>

          <View className="mb-8 mt-2">
            <Text className="text-text-muted text-[10px] font-semibold tracking-[1px] mb-3 uppercase">CATEGORIA</Text>
            {isLoadingData ? <ActivityIndicator color={colors.primary} style={{ marginTop: 20 }} /> : (
              <View className="flex-row flex-wrap gap-3">
                <TouchableOpacity onPress={() => router.push('/new-category')} className="flex-row items-center px-4 py-3 rounded-2xl border border-dashed border-text-muted bg-surface/50">
                  <Feather name="plus" size={16} color={colors.primary} />
                  <Text className="ml-2 text-[13px] font-bold text-primary">Nova</Text>
                </TouchableOpacity>
                
                {categories.filter((cat) => {
                  const isIncomeCat = cat.name.toLowerCase().includes("renda") || cat.name.toLowerCase().includes("salário") || cat.name.toLowerCase().includes("cashback");
                  return type === "INCOME" ? isIncomeCat : !isIncomeCat;
                }).map((cat) => {
                  const isSelected = selectedCategory === cat.id;
                  
                  let buttonStyle = "border-border bg-surface"; 
                  if (isSelected) {
                    buttonStyle = autoSelected ? "border-primary bg-primary/10 shadow-md" : "border-text-main bg-background"; 
                  }

                  return (
                    <TouchableOpacity 
                      key={cat.id} 
                      onPress={() => {
                        setSelectedCategory(cat.id);
                        setAutoSelected(false);
                      }} 
                      className={`flex-row items-center px-4 py-3 rounded-2xl border shadow-sm ${buttonStyle}`}
                    >
                      <Feather name={cat.icon as any} size={16} color={autoSelected && isSelected ? colors.primary : cat.color} />
                      <Text className={`ml-2 text-[13px] font-bold ${isSelected ? (autoSelected ? "text-primary" : "text-text-main") : "text-text-muted"}`}>{cat.name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {goals.length > 0 && (
            <View className="mb-10">
              <Text className="text-text-muted text-[10px] font-semibold tracking-[1px] mb-3 uppercase">VINCULAR A UMA META (OPCIONAL)</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row gap-3">
                {selectedGoal && (
                  <TouchableOpacity onPress={() => setSelectedGoal(null)} className="flex-row items-center px-4 py-3 mr-3 rounded-2xl border border-border bg-surface shadow-sm">
                    <Feather name="x" size={16} color={colors.danger} />
                    <Text className="ml-2 text-[13px] font-bold text-danger">Remover</Text>
                  </TouchableOpacity>
                )}
                {goals.map((goal) => {
                  const isSelected = selectedGoal === goal.id;
                  return (
                    <TouchableOpacity key={goal.id} onPress={() => setSelectedGoal(goal.id)} className={`flex-row items-center px-4 py-3 mr-3 rounded-2xl border shadow-sm ${isSelected ? "border-text-main bg-background" : "border-border bg-surface"}`}>
                      <Feather name={goal.icon as any} size={16} color={goal.color} />
                      <Text className={`ml-2 text-[13px] font-bold ${isSelected ? "text-text-main" : "text-text-muted"}`}>{goal.title}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          <TouchableOpacity onPress={handleSave} disabled={isLoading} activeOpacity={0.8} className={`h-14 rounded-2xl items-center justify-center shadow-lg ${isLoading ? "bg-primary/50" : "bg-primary"}`}>
            {isLoading ? <ActivityIndicator color="#FFFFFF" /> : <Text className="text-white text-[16px] font-bold tracking-[0.5px]">Registrar Transação</Text>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* MODAL DO MODO VIAGEM */}
      <Modal visible={showTravelModal} transparent animationType="fade">
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1">
          <View className="flex-1 justify-center bg-black/60 px-6">
            <View className="bg-surface rounded-[32px] p-8 items-center shadow-2xl">
              <View className="w-16 h-16 bg-primary/10 rounded-full items-center justify-center mb-4">
                <Feather name="map" size={28} color={colors.primary} />
              </View>
              <Text className="text-text-main text-[20px] font-bold text-center mb-2">Para onde está viajando?</Text>
              <Text className="text-text-muted text-[13px] text-center mb-6">
                Todas as despesas a partir de agora serão agrupadas nesta cidade.
              </Text>

              <View className="w-full flex-row items-center bg-background border border-border rounded-xl px-4 h-14 mb-6">
                <Feather name="navigation" size={16} color={colors.primary} className="mr-3" />
                <TextInput
                  value={tempTravelDestination}
                  onChangeText={setTempTravelDestination}
                  placeholder="Ex: Paris, Rio de Janeiro"
                  placeholderTextColor={colors.textMuted}
                  className="flex-1 text-[15px] font-bold text-text-main"
                  autoFocus
                />
              </View>

              <View className="w-full flex-row gap-3">
                <TouchableOpacity 
                  onPress={() => setShowTravelModal(false)}
                  className="flex-1 h-12 bg-background border border-border rounded-xl items-center justify-center"
                >
                  <Text className="text-text-main font-bold">Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  onPress={confirmTravelMode}
                  className="flex-1 h-12 bg-primary rounded-xl items-center justify-center"
                >
                  <Text className="text-white font-bold">Confirmar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      
      {/* MODAL PIX MANTIDO... */}
      <Modal visible={showPixModal} transparent animationType="slide">
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1">
          <View className="flex-1 justify-end bg-black/60">
            <View className="bg-surface rounded-t-[32px] px-8 pt-6 items-center shadow-2xl" style={{ paddingBottom: Math.max(insets.bottom + 20, 40) }}>
              <View className="w-12 h-1.5 bg-border rounded-full mb-6" />
              
              {pixModalStep === "ASK_KEY" && (
                <View className="w-full">
                  <View className="items-center mb-6">
                    <View className="w-16 h-16 bg-primary/10 rounded-full items-center justify-center mb-4">
                      <Feather name="key" size={28} color={colors.primary} />
                    </View>
                    <Text className="text-text-main text-[20px] font-bold text-center">Qual a sua Chave Pix?</Text>
                    <Text className="text-text-muted text-[14px] text-center mt-2 px-4">
                      Para gerar a cobrança, digite a sua chave Pix. Nós guardaremos isso para as próximas vezes de forma segura.
                    </Text>
                  </View>

                  <View className="mb-2">
                    <Text className={`text-[10px] font-semibold tracking-[1px] mb-2 uppercase ml-1 ${pixKeyError ? 'text-danger' : 'text-text-muted'}`}>
                      Sua Chave Pix
                    </Text>
                    <View className={`flex-row items-center bg-surface border rounded-2xl px-4 h-14 ${pixKeyError ? 'border-danger bg-danger/5' : 'border-border'}`}>
                      <Feather name="hash" size={20} color={pixKeyError ? colors.danger : colors.textMuted} className="mr-3" />
                      <TextInput
                        value={tempPixKeyInput}
                        onChangeText={(txt) => {
                          setTempPixKeyInput(txt);
                          if (pixKeyError) setPixKeyError(null); 
                        }}
                        placeholder="Ex: seuemail@email.com"
                        placeholderTextColor={colors.textMuted}
                        className={`flex-1 text-[15px] font-bold ${pixKeyError ? 'text-danger' : 'text-text-main'}`}
                        autoCapitalize="none"
                        keyboardType="default"
                      />
                    </View>
                    
                    {pixKeyError && (
                      <View className="flex-row items-center mt-2 ml-1">
                        <Feather name="alert-circle" size={14} color={colors.danger} />
                        <Text className="text-danger text-[12px] font-bold ml-1">{pixKeyError}</Text>
                      </View>
                    )}
                  </View>

                  <View className="mt-3 px-3 py-3 bg-primary/5 border border-primary/10 rounded-2xl">
                    <Text className="text-text-main text-[11px] font-bold mb-2 tracking-wide uppercase">Como preencher:</Text>
                    <Text className="text-text-muted text-[12px] mb-1.5"><Text className="font-bold">CPF/CNPJ:</Text> 123.456.789-00</Text>
                    <Text className="text-text-muted text-[12px] mb-1.5"><Text className="font-bold">Celular:</Text> (11) 99999-9999 <Text className="text-[10px] italic">(com DDD)</Text></Text>
                    <Text className="text-text-muted text-[12px] mb-1.5"><Text className="font-bold">E-mail:</Text> seu@email.com</Text>
                    <Text className="text-text-muted text-[12px]"><Text className="font-bold">Aleatória:</Text> Copie e cole o código completo</Text>
                  </View>

                  <TouchableOpacity 
                    activeOpacity={0.85}
                    onPress={handleSavePixKeyAndShowQR}
                    className="w-full h-14 mt-6 bg-primary rounded-2xl items-center justify-center shadow-lg"
                  >
                    <Text className="text-white text-[16px] font-bold tracking-[0.5px]">Salvar e Gerar Pix</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    onPress={() => { setShowPixModal(false); router.back(); }}
                    className="mt-4 p-2 items-center"
                  >
                    <Text className="text-text-muted font-bold">Ignorar e Fechar</Text>
                  </TouchableOpacity>
                </View>
              )}

              {pixModalStep === "SHOW_QR" && (
                <View className="w-full items-center">
                  <View className="w-16 h-16 bg-primary/10 rounded-full items-center justify-center mb-4">
                    <Feather name="camera" size={28} color={colors.primary} />
                  </View>
                  
                  <Text className="text-text-main text-[22px] font-extrabold text-center mb-2">Mostre para a galera!</Text>
                  <Text className="text-text-muted text-[15px] text-center mb-6 px-2">
                    A conta deu <Text className="text-text-main font-bold">R$ {pixAmount.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</Text> para cada.
                  </Text>

                  <View className="bg-white p-5 rounded-[24px] shadow-sm border border-gray-200 mb-6 items-center justify-center">
                    {pixPayload ? (
                      <QRCode value={pixPayload} size={200} color="#000000" backgroundColor="#FFFFFF" />
                    ) : null}
                  </View>

                  <TouchableOpacity 
                    activeOpacity={0.85}
                    onPress={() => { setShowPixModal(false); router.back(); }}
                    className="w-full h-14 bg-primary rounded-2xl items-center justify-center shadow-lg mb-4"
                  >
                    <Text className="text-white text-[16px] font-bold tracking-[0.5px]">Feito, bora!</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    onPress={() => {
                      setTempPixKeyInput(savedPixKey || "");
                      setPixModalStep("ASK_KEY");
                    }}
                    className="flex-row items-center justify-center p-2"
                  >
                    <Feather name="edit-3" size={14} color={colors.textMuted} />
                    <Text className="text-text-muted font-bold text-[13px] ml-2">Editar minha chave Pix</Text>
                  </TouchableOpacity>
                </View>
              )}

            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <CustomAlert visible={alertConfig.visible} title={alertConfig.title} message={alertConfig.message} type={alertConfig.type} onClose={alertConfig.onClose} />
    </View>
  );
}