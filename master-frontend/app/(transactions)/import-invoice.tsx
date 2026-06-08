import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { apiFetch } from "@/services/api";
import { CustomAlert } from "../../components/ui/CustomAlert";
import { useThemeColors } from "../../hooks/use-theme-colors";

interface MockTransaction {
  description: string;
  amount: number;
  date: string;
  categoryHint: string;
}

export default function ImportInvoiceScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();

  const [step, setStep] = useState<"IDLE" | "AUTH_LOADING" | "FETCHING_DATA" | "RESULTS">("IDLE");
  const [invoiceItems, setInvoiceItems] = useState<MockTransaction[]>([]);
  const [systemCategories, setSystemCategories] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const [alertConfig, setAlertConfig] = useState({
    visible: false, title: "", message: "", type: "error" as "success" | "error" | "warning", onClose: () => {}
  });

  // CORREÇÃO 1: O modal agora SEMPRE fecha, e depois executa a ação customizada
  const showAlert = (title: string, message: string, type: "success" | "error" | "warning", customOnClose?: () => void) => {
    setAlertConfig({ 
      visible: true, 
      title, 
      message, 
      type, 
      onClose: () => {
        setAlertConfig(prev => ({ ...prev, visible: false }));
        if (customOnClose) customOnClose();
      } 
    });
  };

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await apiFetch("/categories", { method: "GET" });
        if (res.ok) setSystemCategories(await res.json());
      } catch (error) {
        console.error("Erro ao carregar categorias locais", error);
      }
    };
    loadCategories();
  }, []);

  const handleConnectBank = async () => {
    setStep("AUTH_LOADING");
    try {
      const authRes = await apiFetch("/mock-bank/auth", { method: "POST" });
      if (!authRes.ok) throw new Error("Falha na autenticação do banco.");
      const authData = await authRes.json();
      const token = authData.access_token;

      setStep("FETCHING_DATA");

      // CORREÇÃO 2: Usa o apiFetch para evitar erros de IP/Localhost e manda o token no header X-Mock-Token
      const invoiceRes = await apiFetch("/mock-bank/invoice", {
        method: "GET",
        headers: {
          "X-Mock-Token": `Bearer ${token}`
        }
      });

      if (!invoiceRes.ok) throw new Error("Falha ao buscar fatura.");
      const data = await invoiceRes.json();
      
      setInvoiceItems(data);
      setStep("RESULTS");
    } catch (error) {
      showAlert("Erro de Conexão", "Não foi possível conectar com o servidor do banco simulado.", "error", () => setStep("IDLE"));
    }
  };

  const handleImportTransactions = async () => {
    if (systemCategories.length === 0) {
      return showAlert("Aviso", "Você precisa de categorias cadastradas no MASTER para importar despesas.", "warning");
    }

    setIsSaving(true);
    let successCount = 0;

    const fallbackCategory = systemCategories.find(c => !c.name.toLowerCase().includes("renda")) || systemCategories[0];

    try {
      for (const item of invoiceItems) {
        const matchedCategory = systemCategories.find(c => 
          c.name.toLowerCase().includes(item.categoryHint.toLowerCase())
        ) || fallbackCategory;

        const payload = {
          type: "EXPENSE",
          amount: item.amount,
          description: `[Importado] ${item.description}`,
          date: item.date,
          categoryId: matchedCategory.id,
          splitWithCount: 1,
          isRecurring: false
        };

        const res = await apiFetch("/transactions", {
          method: "POST",
          body: JSON.stringify(payload)
        });

        if (res.ok) successCount++;
      }

      showAlert("Importação Concluída", `${successCount} transações da fatura foram adicionadas ao seu controle.`, "success", () => {
        router.back();
      });
    } catch (error) {
      showAlert("Erro", "Houve um problema ao salvar as transações importadas.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconButton}>
          <Feather name="arrow-left" size={20} color={colors.textMain} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textMain }]}>Integração Bancária</Text>
        <View style={{ width: 40 }} /> 
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        {step === "IDLE" && (
          <View style={styles.centerBox}>
            <View style={[styles.iconWrapper, { backgroundColor: colors.primary + '1A', borderColor: colors.primary }]}>
              <Feather name="credit-card" size={48} color={colors.primary} />
            </View>
            <Text style={[styles.title, { color: colors.textMain }]}>Conecte seu Cartão</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              Através do Open Finance simulado, o MASTER conecta ao seu banco para buscar as últimas despesas da sua fatura fechada.
            </Text>

            <TouchableOpacity 
              onPress={handleConnectBank} 
              activeOpacity={0.8} 
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={styles.primaryBtnText}>Iniciar Conexão Segura</Text>
              <Feather name="shield" size={16} color="#FFF" style={{ marginLeft: 8 }} />
            </TouchableOpacity>
          </View>
        )}

        {(step === "AUTH_LOADING" || step === "FETCHING_DATA") && (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={colors.primary} style={{ marginBottom: 24 }} />
            <Text style={[styles.title, { color: colors.textMain }]}>
              {step === "AUTH_LOADING" ? "Autenticando..." : "Baixando Fatura..."}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              {step === "AUTH_LOADING" 
                ? "Negociando token OAuth 2.0 com a API do banco simulado." 
                : "Extraindo lista de transações com segurança."}
            </Text>
          </View>
        )}

        {step === "RESULTS" && (
          <View>
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>Fatura Pronta para Importação</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted, textAlign: 'left', marginBottom: 24 }]}>
              Encontramos {invoiceItems.length} despesas recentes no seu cartão.
            </Text>

            {invoiceItems.map((item, index) => (
              <View key={index} style={[styles.invoiceCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={[styles.invoiceIconBox, { backgroundColor: colors.danger + '1A' }]}>
                  <Feather name="shopping-bag" size={16} color={colors.danger} />
                </View>
                <View style={styles.invoiceInfo}>
                  <Text style={[styles.invoiceDesc, { color: colors.textMain }]}>{item.description}</Text>
                  <Text style={[styles.invoiceDate, { color: colors.textMuted }]}>{new Date(item.date).toLocaleDateString('pt-BR')}</Text>
                </View>
                <Text style={[styles.invoiceAmount, { color: colors.textMain }]}>
                  R$ {item.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </Text>
              </View>
            ))}

            <TouchableOpacity 
              onPress={handleImportTransactions} 
              disabled={isSaving}
              activeOpacity={0.8} 
              style={[styles.primaryBtn, { backgroundColor: colors.primary, marginTop: 32 }]}
            >
              {isSaving ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <>
                  <Text style={styles.primaryBtnText}>Importar para o MASTER</Text>
                  <Feather name="download" size={16} color="#FFF" style={{ marginLeft: 8 }} />
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

      </ScrollView>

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

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingBottom: 16 },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  iconButton: { width: 40, height: 40, justifyContent: 'center', alignItems: 'flex-start' },
  content: { flexGrow: 1, padding: 24, justifyContent: 'center' },
  centerBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40 },
  iconWrapper: { width: 96, height: 96, borderRadius: 48, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 12, textAlign: 'center' },
  subtitle: { fontSize: 14, lineHeight: 22, textAlign: 'center', marginBottom: 40, paddingHorizontal: 16 },
  primaryBtn: { width: '100%', height: 56, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 8 },
  invoiceCard: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 16, borderWidth: 1, marginBottom: 12 },
  invoiceIconBox: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  invoiceInfo: { flex: 1 },
  invoiceDesc: { fontSize: 15, fontWeight: 'bold', marginBottom: 4 },
  invoiceDate: { fontSize: 12 },
  invoiceAmount: { fontSize: 16, fontWeight: 'bold' }
});