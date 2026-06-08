import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { router, useFocusEffect } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Modal, Platform, ScrollView, Switch, Text, TextInput, TouchableOpacity, Vibration, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useCameraPermissions } from 'expo-camera';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';

import { apiFetch } from "@/services/api";
import { CustomAlert } from "../../components/ui/CustomAlert";
import { Input } from "../../components/ui/Input";
import { OCRScanner } from "../../components/ui/OCRScanner";
import { useCategoryBrain } from "../../hooks/use-category-brain";
import { useThemeColors } from "../../hooks/use-theme-colors";
import { detectAndSanitizePixKey, generatePixPayload, validatePixKey } from "../../utils/pix";

// Importando os estilos gerados
import { getStyles } from "../../styles/new-transaction.styles";

interface Category { id: string; name: string; icon: string; color: string; isEssential: boolean; budgetLimit: number | null; }
interface Goal { id: string; title: string; icon: string; color: string; barcode?: string; } // ✅ REQUISITO 30: Adicionado barcode

const MAIN_CURRENCIES = ["BRL", "USD", "EUR"];
const EXTRA_CURRENCIES = ["GBP", "JPY", "CAD", "AUD", "CHF", "ARS", "CNY"];
const CURRENCY_SYMBOLS: Record<string, string> = { BRL: "R$", USD: "US$", EUR: "€", GBP: "£", JPY: "¥", CAD: "C$", AUD: "A$", CHF: "Fr", ARS: "ARS$", CNY: "¥" };

export default function NewTransactionScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors(); 
  const styles = useMemo(() => getStyles(colors), [colors]); 
  
  const { seedLocalBrain, suggestCategory, learnCategory } = useCategoryBrain();
  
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
  
  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type: "success" | "error" | "warning" | "confirm";
    onClose: () => void;
    onConfirm?: () => void;
    confirmText?: string;
  }>({
    visible: false, title: "", message: "", type: "error", onClose: () => {}
  });

  const [savedPixKey, setSavedPixKey] = useState<string | null>(null);
  const [showPixModal, setShowPixModal] = useState(false);
  const [pixModalStep, setPixModalStep] = useState<"ASK_KEY" | "SHOW_QR">("SHOW_QR");
  const [tempPixKeyInput, setTempPixKeyInput] = useState("");
  const [pixPayload, setPixPayload] = useState("");
  const [pixAmount, setPixAmount] = useState(0);
  const [pixKeyError, setPixKeyError] = useState<string | null>(null);

  const [autoSelected, setAutoSelected] = useState(false);

  const [locationName, setLocationName] = useState<string>("");
  const [travelCity, setTravelCity] = useState<string>("");
  const [isFetchingLocation, setIsFetchingLocation] = useState(false);
  const [locationHistory, setLocationHistory] = useState<Record<string, string>>({});

  const [isTravelMode, setIsTravelMode] = useState(false);
  const [showTravelModal, setShowTravelModal] = useState(false);
  const [travelDestination, setTravelDestination] = useState("");
  const [tempTravelDestination, setTempTravelDestination] = useState("");

  const [isListening, setIsListening] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();

  useSpeechRecognitionEvent('start', () => setIsListening(true));
  useSpeechRecognitionEvent('end', () => setIsListening(false));
  useSpeechRecognitionEvent('error', (e) => {
    setIsListening(false);
    console.log("Erro no reconhecimento:", e.error);
  });

  useSpeechRecognitionEvent('result', (e) => {
    let text = "";
    if (e.results && e.results.length > 0) {
      text = e.results[0].transcript || "";
    }

    if (text) {
      text = text.toLowerCase();
      
      const numberMatch = text.match(/\d+(?:[.,]\d+)?/);
      if (numberMatch) {
        const rawNum = numberMatch[0].replace(',', '.');
        const floatNum = parseFloat(rawNum);
        if (!isNaN(floatNum)) {
           setAmountStr(floatNum.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
        }
      }

      const cleanDesc = text
        .replace(/(gastei|comprei|paguei|deu|custou|reais|centavos|com|no|na|um|uma)/gi, '')
        .replace(/[0-9.,]/g, '') 
        .trim();
      
      const finalDesc = cleanDesc.charAt(0).toUpperCase() + cleanDesc.slice(1);
      if (finalDesc) setDescription(finalDesc);

      const suggestedCatId = suggestCategory(text);
      if (suggestedCatId) {
        setSelectedCategory(suggestedCatId);
        setAutoSelected(true);
        Vibration.vibrate([0, 100]); 
        setTimeout(() => setAutoSelected(false), 2000);
      }
    }
  });

  const startListening = async () => {
    try {
      setAmountStr("0,00");
      setDescription("");
      
      const { granted } = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!granted) {
        showAlert("Aviso", "O MASTER precisa de permissão do microfone para ouvir os seus comandos.", "warning");
        return;
      }
      
      await ExpoSpeechRecognitionModule.start({ lang: 'pt-BR' });
    } catch {
      showAlert("Erro", "Não foi possível iniciar o microfone.", "error");
    }
  };

  const openScanner = async () => {
    if (!cameraPermission?.granted) {
      const { granted } = await requestCameraPermission();
      if (!granted) {
        showAlert("Permissão Negada", "Precisamos de acesso à câmera para ler boletos ou códigos de barras.", "warning");
        return;
      }
    }
    setScanned(false);
    setShowScanner(true);
  };

  const handleBarcodeScanned = ({ type: barcodeType, data }: { type: string; data: string }) => {
    if (scanned) return; 
    setScanned(true);
    Vibration.vibrate([0, 100, 100]);

    // ✅ REQUISITO 30: VERIFICA SE É UM PRODUTO DE META ANTES DE TUDO
    const matchedGoal = goals.find(g => g.barcode === data);
    if (matchedGoal) {
      setSelectedGoal(matchedGoal.id);
      setDescription(`Compra da meta: ${matchedGoal.title}`);
      setType("EXPENSE");
      
      setTimeout(() => {
        setShowScanner(false);
        showAlert(
          "Produto Reconhecido!", 
          `Item da meta "${matchedGoal.title}" detectado. Defina o valor pago para abater da meta.`, 
          "success"
        );
      }, 500);
      return; 
    }

    let valueFound = false;
    let val = 0;
    const cleanData = data.replace(/\D/g, ''); 

    // 1. QR CODE DO PIX
    if (data.includes('BR.GOV.BCB.PIX')) {
      const match = data.match(/54\d{2}(\d+(?:\.\d{1,2})?)/); 
      if (match && match[1]) val = parseFloat(match[1]);
    }
    // 2. BOLETOS E CONTAS
    else if (cleanData.length >= 44) {
      if (cleanData.length === 44 && !cleanData.startsWith('8') && (cleanData.startsWith('35') || cleanData.startsWith('33'))) {
         // Não faz nada (Armadilha NF3e)
      }
      else if (cleanData.startsWith('8')) {
        if (cleanData.length === 44) {
          val = parseFloat(cleanData.substring(4, 15)) / 100;
        } else if (cleanData.length >= 47) {
          const valStr = cleanData.substring(4, 11) + cleanData.substring(12, 16);
          val = parseFloat(valStr) / 100;
        }
      }
      else {
        if (cleanData.length === 44) {
          val = parseFloat(cleanData.substring(9, 19)) / 100;
        } else if (cleanData.length >= 47) {
          val = parseFloat(cleanData.substring(37, 47)) / 100;
        }
      }
    }

    if (val > 0) {
      setAmountStr(val.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
      valueFound = true;
      setDescription("Pagamento de Conta/Boleto");

      const suggestedCatId = suggestCategory("boleto conta energia luz agua");
      if (suggestedCatId) {
        setSelectedCategory(suggestedCatId);
        setAutoSelected(true);
        setTimeout(() => setAutoSelected(false), 2000);
      }
    }

    setTimeout(() => {
      setShowScanner(false);
      
      if (valueFound) {
        showAlert("Sucesso", `Valor de R$ ${val.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} extraído!`, "success");
      } else if (data.startsWith('http')) {
        showAlert("Atenção", "Lemos um QR Code de site em vez do boleto.", "warning");
      } else {
        showAlert("Aviso", "Código lido, mas preencha o valor manualmente.", "warning");
      }
    }, 500); 
  };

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

  const showAlert = (
    title: string, 
    message: string, 
    alertType: "success" | "error" | "warning" | "confirm", 
    onClose = () => setAlertConfig(prev => ({ ...prev, visible: false })),
    onConfirm?: () => void,
    confirmText?: string
  ) => {
    setAlertConfig({ visible: true, title, message, type: alertType, onClose, onConfirm, confirmText });
  };

  useFocusEffect(useCallback(() => { 
    fetchFormData(); 
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
        
        let currentLocName = place.street || place.name || "";
        if (place.street && place.name && place.name !== place.street && !place.name.includes(place.street)) {
           currentLocName = `${place.street}, ${place.name}`;
        }

        const currentCity = place.city || place.subregion || "";
        
        setLocationName(currentLocName);
        if (!isTravelMode) {
          setTravelCity(currentCity);
        }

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
    } catch {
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

      if (catRes.ok) {
        const fetchedCats = await catRes.json();
        setCategories(fetchedCats);
        seedLocalBrain(fetchedCats); 
      }
      if (goalRes.ok) setGoals(await goalRes.json());
    } catch {
      showAlert("Erro", "Não foi possível carregar os dados.", "error");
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
    } catch {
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

      await learnCategory(description, selectedCategory);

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
    } catch { 
      showAlert("Erro", "Não foi possível conectar ao servidor.", "error"); 
    } finally { 
      setIsLoading(false); 
    }
  };

  const activeRate = ratesCache[currency] || 1;
  const estimatedBrl = (parseFloat(amountStr.replace(/\./g, "").replace(",", ".")) * activeRate).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconButton}>
          <Feather name="x" size={20} color={colors.textMain} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Nova Transação</Text>
        <View style={styles.headerSpacer} /> 
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"} 
        style={styles.keyboardAvoiding}
        keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
      >
        <ScrollView 
          contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom, 20) + 120 }]}
          showsVerticalScrollIndicator={false} 
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.typeSelectorRow}>
            <TouchableOpacity onPress={() => setType("EXPENSE")} style={[styles.typeTab, type === "EXPENSE" && styles.typeTabExpenseActive]}>
              <Text style={[styles.typeTabText, type === "EXPENSE" ? styles.textExpenseActive : styles.textMuted]}>Despesa</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setType("INCOME")} style={[styles.typeTab, type === "INCOME" && styles.typeTabIncomeActive]}>
              <Text style={[styles.typeTabText, type === "INCOME" ? styles.textIncomeActive : styles.textMuted]}>Receita</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.currencyContainer}>
            <View style={styles.currencyRow}>
              {MAIN_CURRENCIES.map((curr) => (
                <TouchableOpacity
                  key={curr}
                  onPress={() => handleSelectCurrency(curr)}
                  disabled={fetchingCurrencyCode === curr}
                  style={[styles.currencyPill, currency === curr && !EXTRA_CURRENCIES.includes(currency) ? styles.currencyPillActive : styles.currencyPillInactive]}
                >
                  {fetchingCurrencyCode === curr ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Text style={currency === curr && !EXTRA_CURRENCIES.includes(currency) ? styles.currencyTextActive : styles.currencyTextInactive}>
                      {curr}
                    </Text>
                  )}
                </TouchableOpacity>
              ))}
              
              <TouchableOpacity
                onPress={() => setShowExtraCurrencies(!showExtraCurrencies)}
                style={[styles.currencyPill, EXTRA_CURRENCIES.includes(currency) || showExtraCurrencies ? styles.currencyPillActive : styles.currencyPillInactive]}
              >
                <Text style={EXTRA_CURRENCIES.includes(currency) || showExtraCurrencies ? styles.currencyTextActive : styles.currencyTextInactive}>
                  {EXTRA_CURRENCIES.includes(currency) ? currency : "MAIS"}
                </Text>
                <Feather name={showExtraCurrencies ? "chevron-up" : "chevron-down"} size={14} color={EXTRA_CURRENCIES.includes(currency) || showExtraCurrencies ? colors.primary : colors.textMuted} />
              </TouchableOpacity>
            </View>

            {showExtraCurrencies && (
              <View style={styles.extraCurrenciesBox}>
                {EXTRA_CURRENCIES.map((curr) => (
                  <TouchableOpacity
                    key={curr}
                    onPress={() => handleSelectCurrency(curr)}
                    disabled={fetchingCurrencyCode === curr}
                    style={[styles.extraCurrencyPill, currency === curr ? styles.currencyPillActive : [styles.currencyPillInactive, { backgroundColor: colors.background }]]}
                  >
                    {fetchingCurrencyCode === curr ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <Text style={[styles.extraCurrencyText, currency === curr && { color: colors.primary }]}>
                        {curr}
                      </Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          <View style={styles.amountSection}>
            <Text style={styles.amountLabel}>VALOR {currency !== "BRL" && `EM ${currency}`}</Text>
            
            <View style={styles.amountActionsRight}>
              <TouchableOpacity 
                onPress={isListening ? () => ExpoSpeechRecognitionModule.stop() : startListening}
                style={[styles.actionCircleButton, isListening ? styles.micActive : styles.micInactive]}
              >
                {isListening ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <Feather name="mic" size={20} color={colors.primary} />
                )}
              </TouchableOpacity>

              <TouchableOpacity 
                onPress={openScanner}
                style={[styles.actionCircleButton, styles.micInactive]}
              >
                <Feather name="maximize" size={20} color={colors.primary} />
              </TouchableOpacity>
            </View>

            <View style={styles.amountInputRow}>
              <Text style={[styles.amountCurrencySymbol, type === "EXPENSE" ? styles.textDanger : styles.textPrimary]}>{CURRENCY_SYMBOLS[currency] || currency}</Text>
              <TextInput value={amountStr} onChangeText={handleAmountChange} keyboardType="numeric" style={[styles.amountInput, type === "EXPENSE" ? styles.textDanger : styles.textPrimary]} maxLength={10} />
            </View>
            {currency !== "BRL" && <Text style={styles.amountExchangeHint}>≈ R$ {estimatedBrl} (Câmbio: {activeRate.toFixed(2)})</Text>}
          </View>

          {type === "EXPENSE" && (
            <View style={styles.rowBetween}>
              <View style={styles.rowCenter}>
                <View style={styles.iconBoxPrimary}>
                  <Feather name="users" size={18} color={colors.primary} />
                </View>
                <View>
                  <Text style={styles.rowTitle}>Dividir Conta</Text>
                  {splitWithCount > 1 ? (
                    <Text style={styles.rowSubtitlePrimary}>
                      R$ {((parseFloat(amountStr.replace(/\./g, "").replace(",", ".")) * activeRate) / splitWithCount).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} por pessoa
                    </Text>
                  ) : (
                    <Text style={styles.rowSubtitleMuted}>Apenas eu</Text>
                  )}
                </View>
              </View>

              <View style={styles.counterContainer}>
                <TouchableOpacity 
                  onPress={() => setSplitWithCount(Math.max(1, splitWithCount - 1))}
                  activeOpacity={0.7}
                  style={styles.counterBtn}
                >
                  <Feather name="minus" size={16} color={splitWithCount > 1 ? colors.textMain : colors.textMuted} />
                </TouchableOpacity>
                <Text style={styles.counterValue}>{splitWithCount}</Text>
                <TouchableOpacity 
                  onPress={() => setSplitWithCount(splitWithCount + 1)}
                  activeOpacity={0.7}
                  style={styles.counterBtn}
                >
                  <Feather name="plus" size={16} color={colors.textMain} />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {type === "EXPENSE" && (
            <View style={styles.rowBetween}>
              <View style={styles.rowFlex1}>
                <View style={styles.iconBoxPrimary}>
                  <Feather name="refresh-cw" size={18} color={colors.primary} />
                </View>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={styles.rowTitle}>Assinatura / Fixo</Text>
                  <Text style={[styles.rowSubtitleMuted, { fontSize: 11 }]}>Despesa repete mensalmente</Text>
                </View>
              </View>
              
              <TouchableOpacity 
                onPress={() => setIsRecurring(!isRecurring)}
                activeOpacity={0.8}
                style={[styles.toggleTrack, isRecurring ? styles.toggleTrackActive : styles.toggleTrackInactive]}
              >
                <View style={[styles.toggleThumb, isRecurring ? styles.toggleThumbActive : styles.toggleThumbInactive]} />
              </TouchableOpacity>
            </View>
          )}

          <Input 
            label="Descrição" 
            iconName="edit-2" 
            placeholder="Ex: Almoço, Uber, Conta de Luz" 
            value={description} 
            onChangeText={(text) => {
              setDescription(text);
              
              const suggestedCatId = suggestCategory(text);
              
              if (suggestedCatId && !selectedCategory) {
                if (categories.find(c => c.id === suggestedCatId)) {
                  setSelectedCategory(suggestedCatId);
                  setAutoSelected(true);
                  Vibration.vibrate([0, 50]); 
                  setTimeout(() => setAutoSelected(false), 1500); 
                }
              }

              if (text.trim().length === 0) {
                setSelectedCategory(null);
                setAutoSelected(false);
              }
            }} 
          />

          <View style={styles.travelCard}>
            <View style={styles.rowBetween}>
              <View style={styles.rowCenter}>
                <View style={[styles.iconBoxPrimary, isTravelMode ? styles.travelIconBoxActive : styles.travelIconBoxInactive]}>
                  <Feather name="map" size={18} color={isTravelMode ? colors.primary : colors.textMain} />
                </View>
                <View>
                  <Text style={[styles.rowTitle, { fontSize: 15 }]}>Modo Viagem</Text>
                  {isTravelMode ? (
                    <Text style={styles.rowSubtitlePrimary}>{travelDestination}</Text>
                  ) : (
                    <Text style={[styles.rowSubtitleMuted, { fontSize: 11 }]}>Agrupar gastos na cidade</Text>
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

            {!isTravelMode && (
              <View style={styles.travelDivider}>
                <Text style={styles.sectionSubLabel}>Localização (Opcional)</Text>
                
                <View style={styles.locationInputRow}>
                  <Feather name="map-pin" size={16} color={colors.textMuted} style={{ marginRight: 12 }} />
                  <TextInput
                    style={styles.locationInput}
                    placeholder="Estabelecimento / Rua"
                    placeholderTextColor={colors.textMuted}
                    value={locationName}
                    onChangeText={setLocationName}
                  />
                  <TouchableOpacity onPress={fetchLocationAndSuggest} disabled={isFetchingLocation} style={styles.gpsBtn}>
                    {isFetchingLocation ? <ActivityIndicator size="small" color={colors.primary}/> : <Text style={styles.gpsBtnText}>Usar GPS</Text>}
                  </TouchableOpacity>
                </View>

                <View style={styles.locationInputRow}>
                  <Feather name="globe" size={16} color={colors.textMuted} style={{ marginRight: 12 }} />
                  <TextInput
                    style={styles.locationInput}
                    placeholder="Nome da Cidade"
                    placeholderTextColor={colors.textMuted}
                    value={travelCity}
                    onChangeText={setTravelCity}
                  />
                </View>
              </View>
            )}
          </View>

          <View style={styles.categorySection}>
            <Text style={styles.sectionSubLabel}>CATEGORIA</Text>
            {isLoadingData ? <ActivityIndicator color={colors.primary} style={{ marginTop: 20 }} /> : (
              <View style={styles.categoryGrid}>
                <TouchableOpacity onPress={() => router.push('/new-category')} style={styles.categoryBtnNew}>
                  <Feather name="plus" size={16} color={colors.primary} />
                  <Text style={styles.categoryBtnNewText}>Nova</Text>
                </TouchableOpacity>
                
                {categories.filter((cat) => {
                  const isIncomeCat = cat.name.toLowerCase().includes("renda") || cat.name.toLowerCase().includes("salário") || cat.name.toLowerCase().includes("cashback");
                  return type === "INCOME" ? isIncomeCat : !isIncomeCat;
                }).map((cat) => {
                  const isSelected = selectedCategory === cat.id;
                  return (
                    <TouchableOpacity 
                      key={cat.id} 
                      onPress={() => {
                        setSelectedCategory(cat.id);
                        setAutoSelected(false);
                      }} 
                      onLongPress={() => {
                        showAlert(
                          "Excluir Categoria",
                          `Tem certeza que deseja apagar a categoria "${cat.name}"?`,
                          "confirm",
                          () => setAlertConfig(prev => ({ ...prev, visible: false })),
                          async () => {
                            setAlertConfig(prev => ({ ...prev, visible: false }));
                            setIsLoadingData(true);
                            try {
                              const res = await apiFetch(`/categories/${cat.id}`, { method: 'DELETE' });
                              if (res.ok) {
                                setCategories(prev => prev.filter(c => c.id !== cat.id));
                                if (selectedCategory === cat.id) setSelectedCategory(null);
                              } else {
                                throw new Error();
                              }
                            } catch {
                              showAlert("Erro", "Não foi possível excluir a categoria.", "error");
                            } finally {
                              setIsLoadingData(false);
                            }
                          },
                          "Excluir"
                        );
                      }}
                      style={[styles.categoryBtn, isSelected ? (autoSelected ? styles.categoryBtnAuto : styles.categoryBtnSelected) : styles.categoryBtnNormal]}
                    >
                      <Feather name={cat.icon as any} size={16} color={autoSelected && isSelected ? colors.primary : cat.color} />
                      <Text style={[styles.categoryBtnText, isSelected ? (autoSelected ? { color: colors.primary } : { color: colors.textMain }) : { color: colors.textMuted }]}>{cat.name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {goals.length > 0 && (
            <View style={styles.goalsSection}>
              <Text style={styles.sectionSubLabel}>VINCULAR A UMA META (OPCIONAL)</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.goalsScrollContent}>
                {selectedGoal && (
                  <TouchableOpacity onPress={() => setSelectedGoal(null)} style={styles.goalBtnRemove}>
                    <Feather name="x" size={16} color={colors.danger} />
                    <Text style={[styles.goalBtnText, { color: colors.danger }]}>Remover</Text>
                  </TouchableOpacity>
                )}
                {goals.map((goal) => {
                  const isSelected = selectedGoal === goal.id;
                  return (
                    <TouchableOpacity key={goal.id} onPress={() => setSelectedGoal(goal.id)} style={[styles.goalBtn, isSelected ? styles.goalBtnSelected : styles.goalBtnNormal]}>
                      <Feather name={goal.icon as any} size={16} color={goal.color} />
                      <Text style={[styles.goalBtnText, isSelected ? { color: colors.textMain } : { color: colors.textMuted }]}>{goal.title}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          <TouchableOpacity onPress={handleSave} disabled={isLoading} activeOpacity={0.8} style={[styles.saveBtn, isLoading ? styles.saveBtnDisabled : styles.saveBtnActive]}>
            {isLoading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveBtnText}>Registrar Transação</Text>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={showTravelModal} transparent animationType="fade">
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
          <View style={styles.modalTravelOverlay}>
            <View style={styles.modalTravelContent}>
              <View style={styles.modalTravelIconBox}>
                <Feather name="map" size={28} color={colors.primary} />
              </View>
              <Text style={styles.modalTravelTitle}>Para onde está viajando?</Text>
              <Text style={styles.modalTravelDesc}>
                Todas as despesas a partir de agora serão agrupadas nesta cidade.
              </Text>

              <View style={styles.modalTravelInputRow}>
                <Feather name="navigation" size={16} color={colors.primary} style={{ marginRight: 12 }} />
                <TextInput
                  value={tempTravelDestination}
                  onChangeText={setTempTravelDestination}
                  placeholder="Ex: Paris, Rio de Janeiro"
                  placeholderTextColor={colors.textMuted}
                  style={styles.modalTravelInput}
                  autoFocus
                />
              </View>

              <View style={styles.modalBtnRow}>
                <TouchableOpacity 
                  onPress={() => setShowTravelModal(false)}
                  style={styles.modalBtnCancel}
                >
                  <Text style={{ color: colors.textMain, fontWeight: 'bold' }}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  onPress={confirmTravelMode}
                  style={styles.modalBtnConfirm}
                >
                  <Text style={{ color: '#FFF', fontWeight: 'bold' }}>Confirmar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      
      <Modal visible={showPixModal} transparent animationType="slide">
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
          <View style={styles.modalPixOverlay}>
            <View style={[styles.modalPixContent, { paddingBottom: Math.max(insets.bottom + 20, 40) }]}>
              <View style={styles.modalDragIndicator} />
              
              {pixModalStep === "ASK_KEY" && (
                <View style={styles.pixStepContainer}>
                  <View style={{ alignItems: 'center', marginBottom: 24 }}>
                    <View style={styles.pixIconBox}>
                      <Feather name="key" size={28} color={colors.primary} />
                    </View>
                    <Text style={styles.pixTitle}>Qual a sua Chave Pix?</Text>
                    <Text style={styles.pixDesc}>
                      Para gerar a cobrança, digite a sua chave Pix. Nós guardaremos isso para as próximas vezes de forma segura.
                    </Text>
                  </View>

                  <View style={{ marginBottom: 8, width: '100%' }}>
                    <Text style={[styles.pixInputLabel, pixKeyError ? { color: colors.danger } : { color: colors.textMuted }]}>
                      Sua Chave Pix
                    </Text>
                    <View style={[styles.pixInputRow, pixKeyError ? { borderColor: colors.danger, backgroundColor: colors.danger + '0D' } : { borderColor: colors.border }]}>
                      <Feather name="hash" size={20} color={pixKeyError ? colors.danger : colors.textMuted} style={{ marginRight: 12 }} />
                      <TextInput
                        value={tempPixKeyInput}
                        onChangeText={(txt) => {
                          setTempPixKeyInput(txt);
                          if (pixKeyError) setPixKeyError(null); 
                        }}
                        placeholder="Ex: seuemail@email.com"
                        placeholderTextColor={colors.textMuted}
                        style={[styles.pixInput, pixKeyError ? { color: colors.danger } : { color: colors.textMain }]}
                        autoCapitalize="none"
                        keyboardType="default"
                      />
                    </View>
                    
                    {pixKeyError && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, marginLeft: 4 }}>
                        <Feather name="alert-circle" size={14} color={colors.danger} />
                        <Text style={{ color: colors.danger, fontSize: 12, fontWeight: 'bold', marginLeft: 4 }}>{pixKeyError}</Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.pixHelperBox}>
                    <Text style={styles.pixHelperTitle}>Como preencher:</Text>
                    <Text style={styles.pixHelperText}><Text style={{ fontWeight: 'bold', color: colors.textMain }}>CPF/CNPJ:</Text> 123.456.789-00</Text>
                    <Text style={styles.pixHelperText}><Text style={{ fontWeight: 'bold', color: colors.textMain }}>Celular:</Text> (11) 99999-9999 <Text style={{ fontSize: 10, fontStyle: 'italic' }}>(com DDD)</Text></Text>
                    <Text style={styles.pixHelperText}><Text style={{ fontWeight: 'bold', color: colors.textMain }}>E-mail:</Text> seu@email.com</Text>
                    <Text style={styles.pixHelperText}><Text style={{ fontWeight: 'bold', color: colors.textMain }}>Aleatória:</Text> Copie e cole o código completo</Text>
                  </View>

                  <TouchableOpacity 
                    activeOpacity={0.85}
                    onPress={handleSavePixKeyAndShowQR}
                    style={styles.pixBtnSave}
                  >
                    <Text style={styles.saveBtnText}>Salvar e Gerar Pix</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    onPress={() => { setShowPixModal(false); router.back(); }}
                    style={styles.pixBtnClose}
                  >
                    <Text style={{ color: colors.textMuted, fontWeight: 'bold' }}>Ignorar e Fechar</Text>
                  </TouchableOpacity>
                </View>
              )}

              {pixModalStep === "SHOW_QR" && (
                <View style={styles.pixStepContainer}>
                  <View style={styles.pixIconBox}>
                    <Feather name="camera" size={28} color={colors.primary} />
                  </View>
                  
                  <Text style={styles.pixTitleLg}>Mostre para a galera!</Text>
                  <Text style={[styles.pixDesc, { marginBottom: 24 }]}>
                    A conta deu <Text style={{ fontWeight: 'bold', color: colors.textMain }}>R$ {pixAmount.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</Text> para cada.
                  </Text>

                  <View style={styles.pixQRBox}>
                    {pixPayload ? (
                      <QRCode value={pixPayload} size={200} color="#000000" backgroundColor="#FFFFFF" />
                    ) : null}
                  </View>

                  <TouchableOpacity 
                    activeOpacity={0.85}
                    onPress={() => { setShowPixModal(false); router.back(); }}
                    style={[styles.pixBtnSave, { marginBottom: 16 }]}
                  >
                    <Text style={styles.saveBtnText}>Feito, bora!</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    onPress={() => {
                      setTempPixKeyInput(savedPixKey || "");
                      setPixModalStep("ASK_KEY");
                    }}
                    style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 8 }}
                  >
                    <Feather name="edit-3" size={14} color={colors.textMuted} />
                    <Text style={{ color: colors.textMuted, fontWeight: 'bold', fontSize: 13, marginLeft: 8 }}>Editar minha chave Pix</Text>
                  </TouchableOpacity>
                </View>
              )}

            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ✅ COMPONENTE EXTERNALIZADO DO OCR */}
      <OCRScanner 
        visible={showScanner}
        scanned={scanned}
        onClose={() => setShowScanner(false)}
        onBarcodeScanned={handleBarcodeScanned}
        onOCRExtracted={(maxValue) => {
          setAmountStr(maxValue.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
          setDescription("Gasto com Cupom Fiscal");
          setShowScanner(false);
          showAlert("Sucesso", `O valor de R$ ${maxValue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} foi extraído do cupom!`, "success");
        }}
        onError={(msg) => showAlert("Erro", msg, "error")}
      />

      <CustomAlert 
        visible={alertConfig.visible} 
        title={alertConfig.title} 
        message={alertConfig.message} 
        type={alertConfig.type} 
        onClose={alertConfig.onClose} 
        onConfirm={alertConfig.onConfirm}
        confirmText={alertConfig.confirmText}
      />
    </View>
  );
}