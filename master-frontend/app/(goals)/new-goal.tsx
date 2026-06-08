import { Feather } from "@expo/vector-icons";
import { useCameraPermissions } from 'expo-camera';
import { router } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
    ActivityIndicator,
    Keyboard,
    Platform,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { apiFetch } from "@/services/api";
import { CustomAlert } from "../../components/ui/CustomAlert";
import { Input } from "../../components/ui/Input";
import { OCRScanner } from "../../components/ui/OCRScanner";
import { useThemeColors } from "../../hooks/use-theme-colors";
import { getStyles } from "../../styles/new-goal.styles";

const ICONS = ["target", "shield", "send", "home", "truck", "heart", "briefcase", "gift"] as const;
const COLORS = ["#00D6BA", "#BF5AF2", "#32ADE6", "#FF9F0A", "#FF453A", "#FFD60A", "#30D158", "#8E8E93"];

export default function NewGoalScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const styles = useMemo(() => getStyles(colors), [colors]); 
  const scrollViewRef = useRef<ScrollView>(null);
  
  const [title, setTitle] = useState("");
  const [targetAmountStr, setTargetAmountStr] = useState("0,00");
  const [deadline, setDeadline] = useState("");
  const [selectedIcon, setSelectedIcon] = useState<string>(ICONS[0]);
  const [selectedColor, setSelectedColor] = useState<string>(COLORS[0]);
  
  
  const [barcode, setBarcode] = useState("");
  const [showScanner, setShowScanner] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();

  const [isSearchingProduct, setIsSearchingProduct] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [keyboardSpace, setKeyboardSpace] = useState(0);

  const [alertConfig, setAlertConfig] = useState({
    visible: false, title: "", message: "", type: "error" as "success" | "error" | "warning", onClose: () => {}
  });

  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSubscription = Keyboard.addListener(showEvent, (e) => setKeyboardSpace(e.endCoordinates.height));
    const hideSubscription = Keyboard.addListener(hideEvent, () => setKeyboardSpace(0));

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const showAlert = (title: string, message: string, type: "success" | "error" | "warning", onClose = () => setAlertConfig(prev => ({ ...prev, visible: false }))) => {
    setAlertConfig({ visible: true, title, message, type, onClose });
  };

  const handleAmountChange = (text: string) => {
    const numericValue = text.replace(/\D/g, "");
    if (numericValue.length === 0) {
      setTargetAmountStr("0,00");
      return;
    }
    const floatValue = parseInt(numericValue, 10) / 100;
    setTargetAmountStr(floatValue.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  };
  
  const fetchCosmosProduct = async (scannedBarcode: string) => {
  setIsSearchingProduct(true);
  try {
    const cosmosToken = process.env.EXPO_PUBLIC_COSMOS_API_TOKEN; 
    
    if (!cosmosToken) {
      throw new Error("Token da API Cosmos não encontrado. Verifique seu arquivo .env");
    }

    const response = await fetch(`https://api.cosmos.bluesoft.com.br/gtins/${scannedBarcode}.json`, {
      method: 'GET',
      headers: {
        'X-Cosmos-Token': cosmosToken,
        'Content-Type': 'application/json',
        'User-Agent': 'MasterApp/1.0' 
      }
    });

    if (response.ok) {
      const data = await response.json();
      if (data.description) {
        
        setTitle(data.description);
        showAlert("Produto Encontrado!", data.description, "success");
      }
    } else if (response.status === 404) {
      showAlert("Aviso", "Produto não encontrado na base de dados. Preencha o nome manualmente.", "warning");
    } else {
      throw new Error(`Erro na API: Status ${response.status}`);
    }
  } catch (error) {
    console.error("Erro na Cosmos API:", error);
    showAlert("Erro", "Falha de conexão com o banco de produtos.", "error");
  } finally {
    setIsSearchingProduct(false);
  }
};

  const openScanner = async () => {
    if (!cameraPermission?.granted) {
      const { granted } = await requestCameraPermission();
      if (!granted) {
        showAlert("Permissão Negada", "Precisamos de acesso à câmera para ler o código do produto.", "warning");
        return;
      }
    }
    setScanned(false);
    setShowScanner(true);
  };

  const handleSave = async () => {
    if (!title.trim()) return showAlert("Aviso", "Dê um nome para a sua meta.", "warning");
    
    const numericAmount = parseFloat(targetAmountStr.replace(/\./g, "").replace(",", "."));
    if (numericAmount <= 0) return showAlert("Aviso", "O valor alvo deve ser maior que zero.", "warning");

    setIsLoading(true);

    try {
      const response = await apiFetch("/goals", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          targetAmount: numericAmount,
          deadline: deadline.trim() || null,
          icon: selectedIcon,
          color: selectedColor,
          barcode: barcode.trim() || null 
        })
      });

      if (!response.ok) throw new Error("Erro ao criar meta no servidor");

      showAlert("Sucesso!", "Meta criada com sucesso.", "success", () => {
        setAlertConfig(prev => ({ ...prev, visible: false }));
        router.back(); 
      });

    } catch (error) {
      console.error(error);
      showAlert("Erro", "Não foi possível salvar a meta. Verifique a conexão.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeButton}>
          <Feather name="x" size={20} color={colors.textMain} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Nova Meta</Text>
        <View style={styles.headerSpacer} /> 
      </View>

      <ScrollView 
        ref={scrollViewRef}
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingBottom: Math.max(insets.bottom, 24) + keyboardSpace }} 
        showsVerticalScrollIndicator={false} 
        keyboardShouldPersistTaps="handled"
      >
        
        {/* PREVIEW DA META */}
        <View style={styles.previewContainer}>
          <View style={[styles.previewIconBox, { borderColor: selectedColor, backgroundColor: `${selectedColor}20` }]}>
            <Feather name={selectedIcon as any} size={32} color={selectedColor} />
          </View>
          <Text style={styles.previewTitle}>{title || "Nome da Meta"}</Text>
          <Text style={styles.previewAmount}>
            Alvo: R$ {targetAmountStr}
          </Text>
        </View>

        <Input 
          label="Nome da Meta" 
          iconName="target" 
          placeholder="Ex: Viagem de Férias" 
          value={title} 
          onChangeText={setTitle} 
        />

        <View style={styles.inputGroup}>
          <Text style={styles.sectionTitle}>Valor Alvo (O que deseja juntar)</Text>
          <View style={styles.amountInputWrapper}>
            <Text style={styles.currencySymbol}>R$</Text>
            <TextInput
              value={targetAmountStr}
              onChangeText={handleAmountChange}
              keyboardType="numeric"
              style={styles.amountInput}
              maxLength={12}
            />
          </View>
        </View>

        <Input 
          label="Prazo Limite (Opcional)" 
          iconName="calendar" 
          placeholder="Ex: Dez 2026" 
          value={deadline} 
          onChangeText={setDeadline} 
        />

        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Escolha um ícone</Text>
          <View style={styles.grid}>
            {ICONS.map(icon => (
              <TouchableOpacity 
                key={icon} onPress={() => setSelectedIcon(icon)}
                style={[
                  styles.iconButton, 
                  { 
                    borderColor: selectedIcon === icon ? colors.primary : colors.border, 
                    backgroundColor: selectedIcon === icon ? colors.primary + '1A' : colors.surface 
                  }
                ]}
              >
                <Feather name={icon as any} size={20} color={selectedIcon === icon ? colors.primary : colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Escolha uma cor</Text>
          <View style={styles.grid}>
            {COLORS.map(color => (
              <TouchableOpacity 
                key={color} onPress={() => setSelectedColor(color)}
                style={[
                  styles.colorButton, 
                  { 
                    backgroundColor: color,
                    borderColor: selectedColor === color ? colors.textMain : "transparent"
                  }
                ]}
              />
            ))}
          </View>
        </View>

        <View style={[styles.sectionContainer, { marginBottom: 40, marginTop: 16 }]}>
          <Text style={styles.sectionTitle}>Código de Barras do Produto (Opcional)</Text>
          <TouchableOpacity 
            onPress={openScanner} 
            disabled={isSearchingProduct}
            style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.border }}
          >
            <Feather name="maximize" size={20} color={colors.primary} />
            <Text style={{ color: colors.textMain, marginLeft: 12, flex: 1, fontSize: 16 }} numberOfLines={1}>
              {isSearchingProduct ? "Buscando produto..." : barcode ? `Código: ${barcode}` : "Escanear caixa do produto"}
            </Text>
            
            {isSearchingProduct ? (
              <ActivityIndicator size="small" color={colors.primary} style={{ padding: 4 }} />
            ) : barcode ? (
              <TouchableOpacity onPress={() => {setBarcode(""); setTitle("");}} style={{ padding: 4 }}>
                <Feather name="x" size={16} color={colors.danger} />
              </TouchableOpacity>
            ) : null}
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={handleSave} disabled={isLoading} activeOpacity={0.8}
          style={[styles.saveButton, { backgroundColor: isLoading ? colors.primary + '80' : colors.primary }]}
        >
          {isLoading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveButtonText}>Criar Meta</Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* ✅ REQUISITO 30: Componente do Scanner */}
      <OCRScanner 
        visible={showScanner}
        scanned={scanned}
        onClose={() => setShowScanner(false)}
        onBarcodeScanned={async ({ data }) => {
          if (scanned) return;
          setScanned(true);
          setBarcode(data);
          setShowScanner(false);
          await fetchCosmosProduct(data);
        }}
        onOCRExtracted={() => {}}
        onError={(msg) => showAlert("Erro", msg, "error")}
      />

      <CustomAlert 
        visible={alertConfig.visible} 
        title={alertConfig.title} 
        message={alertConfig.message} 
        type={alertConfig.type} 
        onClose={alertConfig.onClose} 
      />
    </View>
  );
}