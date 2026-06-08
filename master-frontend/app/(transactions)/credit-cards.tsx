import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { apiFetch } from "@/services/api";
import { CustomAlert } from "../../components/ui/CustomAlert";
import { useThemeColors } from "../../hooks/use-theme-colors";

interface InvoiceItem {
  description: string;
  amount: number;
  date: string;
  categoryHint: string;
}

interface Invoice {
  id: string;
  month: string;
  total: number;
  items: InvoiceItem[];
  paidAt: string;
}

export default function CreditCardsScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [systemCategories, setSystemCategories] = useState<any[]>([]);
  const [syncStep, setSyncStep] = useState<"IDLE" | "SYNCING">("IDLE");
  
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  const [alertConfig, setAlertConfig] = useState({
    visible: false, title: "", message: "", type: "error" as "success" | "error" | "warning", onClose: () => {}
  });

  const showAlert = (title: string, message: string, type: "success" | "error" | "warning", customOnClose?: () => void) => {
    setAlertConfig({ 
      visible: true, title, message, type, 
      onClose: () => { setAlertConfig(prev => ({ ...prev, visible: false })); if (customOnClose) customOnClose(); } 
    });
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const storedInvoices = await AsyncStorage.getItem("master_cc_invoices");
      if (storedInvoices) setInvoices(JSON.parse(storedInvoices));

      const res = await apiFetch("/categories", { method: "GET" });
      if (res.ok) setSystemCategories(await res.json());
    } catch (_error) {
      console.error("Erro ao carregar dados iniciais");
    }
  };

  const handleSyncInvoice = async () => {
    if (systemCategories.length === 0) {
      return showAlert("Aviso", "Você precisa de categorias cadastradas no MASTER.", "warning");
    }

    setSyncStep("SYNCING");
    try {
      // 1. Simula Autenticação OAuth
      const authRes = await apiFetch("/mock-bank/auth", { method: "POST" });
      if (!authRes.ok) throw new Error("Falha na autenticação");
      const authData = await authRes.json();

      // 2. Busca Fatura Mockada
      const invoiceRes = await apiFetch("/mock-bank/invoice", {
        method: "GET",
        headers: { "X-Mock-Token": `Bearer ${authData.access_token}` }
      });
      if (!invoiceRes.ok) throw new Error("Falha ao buscar fatura");
      
      const items: InvoiceItem[] = await invoiceRes.json();
      const totalAmount = items.reduce((acc, curr) => acc + curr.amount, 0);

      // 3. REGISTRA CADA DESPESA INDIVIDUALMENTE NO BANCO DE DADOS
      const fallbackCategory = systemCategories.find(c => !c.name.toLowerCase().includes("renda")) || systemCategories[0];
      
      for (const item of items) {
        // Tenta achar uma categoria que combine com a dica do banco (ex: "Alimentação")
        const matchedCategory = systemCategories.find(c => 
          c.name.toLowerCase().includes(item.categoryHint.toLowerCase())
        ) || fallbackCategory;

        const payload = {
          type: "EXPENSE",
          amount: item.amount,
          description: `[Fatura] ${item.description}`, // Adiciona a tag no nome
          date: item.date, // Usa a data real em que a compra foi feita no cartão
          categoryId: matchedCategory.id,
          splitWithCount: 1,
          isRecurring: false
        };

        // Salva a transação individual no Java
        await apiFetch("/transactions", {
          method: "POST",
          body: JSON.stringify(payload)
        });
      }

      // 4. Salva os detalhes da Fatura no AsyncStorage para mostrar o resumo na tela visual
      const newInvoice: Invoice = {
        id: Date.now().toString(),
        month: new Date().toLocaleString('pt-BR', { month: 'long', year: 'numeric' }),
        total: totalAmount,
        items: items,
        paidAt: new Date().toISOString()
      };

      const updatedInvoices = [newInvoice, ...invoices];
      setInvoices(updatedInvoices);
      await AsyncStorage.setItem("master_cc_invoices", JSON.stringify(updatedInvoices));

      showAlert("Fatura Sincronizada", `R$ ${totalAmount.toLocaleString('pt-BR', {minimumFractionDigits: 2})} processados. As despesas foram detalhadas e cadastradas!`, "success");
    } catch (_error) {
      showAlert("Erro de Conexão", "Não foi possível sincronizar com o banco simulado.", "error");
    } finally {
      setSyncStep("IDLE");
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconButton}>
          <Feather name="arrow-left" size={20} color={colors.textMain} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textMain }]}>Cartões e Faturas</Text>
        <View style={{ width: 40 }} /> 
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        {/* BOTÃO DE IMPORTAR FATURA NO TOPO DA TELA */}
        <TouchableOpacity 
          onPress={handleSyncInvoice} 
          disabled={syncStep === "SYNCING"}
          activeOpacity={0.8}
          style={{ 
            flexDirection: 'row', 
            alignItems: 'center', 
            backgroundColor: colors.surface, 
            padding: 16, 
            borderRadius: 16, 
            borderWidth: 1, 
            borderColor: colors.border, 
            marginBottom: 24,
          }}
        >
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary + '1A', alignItems: 'center', justifyContent: 'center', marginRight: 16 }}>
            {syncStep === "SYNCING" ? (
              <ActivityIndicator color={colors.primary} size="small" />
            ) : (
              <Feather name="download-cloud" size={20} color={colors.primary} />
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.textMain, fontWeight: 'bold', fontSize: 16 }}>Importar Fatura</Text>
            <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 2 }}>
              {syncStep === "SYNCING" ? "Conectando ao banco simulado..." : "Buscar gastos fechados no Open Finance"}
            </Text>
          </View>
          <Feather name="chevron-right" size={20} color={colors.textMuted} />
        </TouchableOpacity>

        {/* CARTÃO DE CRÉDITO VISUAL */}
        <View style={[styles.creditCard, { shadowColor: colors.primary }]}>
          <View style={styles.ccHeader}>
            <Feather name="shield" size={24} color="#FFF" />
            <Text style={styles.ccLogo}>MASTER CARD</Text>
          </View>
          <Text style={styles.ccChip}>🪪</Text>
          <Text style={styles.ccNumber}>••••  ••••  ••••  1234</Text>
          <View style={styles.ccFooter}>
            <View>
              <Text style={styles.ccLabel}>Titular</Text>
              <Text style={styles.ccName}>GIOVANNI KANJISCUK</Text>
            </View>
            <View>
              <Text style={styles.ccLabel}>Vencimento</Text>
              <Text style={styles.ccName}>Dia 10</Text>
            </View>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.textMain, marginTop: 8 }]}>Histórico de Faturas</Text>

        {invoices.length === 0 ? (
          <View style={styles.emptyBox}>
            <Feather name="inbox" size={32} color={colors.textMuted} style={{ marginBottom: 12 }} />
            <Text style={{ color: colors.textMuted, textAlign: 'center' }}>Nenhuma fatura importada ainda. Clique no botão acima para sincronizar.</Text>
          </View>
        ) : (
          invoices.map((invoice) => (
            <TouchableOpacity 
              key={invoice.id} 
              onPress={() => setSelectedInvoice(invoice)}
              style={[styles.invoiceItem, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <View style={[styles.invoiceIcon, { backgroundColor: colors.primary + '1A' }]}>
                <Feather name="file-text" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.invoiceMonth, { color: colors.textMain, textTransform: 'capitalize', fontWeight: 'bold' }]}>
                  {invoice.month}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>{invoice.items.length} compras na fatura</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.invoiceAmount, { color: colors.danger }]}>
                  R$ {invoice.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </Text>
                <Text style={{ color: colors.primary, fontSize: 11, fontWeight: 'bold' }}>PAGO</Text>
              </View>
            </TouchableOpacity>
          ))
        )}

      </ScrollView>

      {/* MODAL COM OS DETALHES DA FATURA (AS COMPRAS INDIVIDUAIS) */}
      <Modal visible={!!selectedInvoice} transparent animationType="slide" onRequestClose={() => setSelectedInvoice(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.background, paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.modalDragIndicator} />
            
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.textMain, textTransform: 'capitalize' }}>
                Fatura de {selectedInvoice?.month}
              </Text>
              <TouchableOpacity onPress={() => setSelectedInvoice(null)}>
                <Feather name="x" size={24} color={colors.textMain} />
              </TouchableOpacity>
            </View>

            <View style={{ backgroundColor: colors.surface, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 24, alignItems: 'center' }}>
              <Text style={{ color: colors.textMuted, fontSize: 13, marginBottom: 4 }}>Total Debitado do Saldo</Text>
              <Text style={{ color: colors.textMain, fontSize: 24, fontWeight: 'bold' }}>
                R$ {selectedInvoice?.total?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </Text>
            </View>

            <Text style={{ color: colors.textMain, fontWeight: 'bold', marginBottom: 12 }}>Detalhamento das Compras</Text>
            
            <ScrollView showsVerticalScrollIndicator={false}>
              {selectedInvoice?.items.map((item, idx) => (
                <View key={idx} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                  <View style={{ flex: 1, paddingRight: 16 }}>
                    <Text style={{ color: colors.textMain, fontWeight: 'bold', fontSize: 15 }} numberOfLines={1}>{item.description}</Text>
                    <Text style={{ color: colors.textMuted, fontSize: 12 }}>{new Date(item.date).toLocaleDateString('pt-BR')} • {item.categoryHint}</Text>
                  </View>
                  <Text style={{ color: colors.textMain, fontWeight: 'bold' }}>
                    R$ {item.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </Text>
                </View>
              ))}
            </ScrollView>
            
          </View>
        </View>
      </Modal>

      <CustomAlert visible={alertConfig.visible} title={alertConfig.title} message={alertConfig.message} type={alertConfig.type} onClose={alertConfig.onClose} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingBottom: 16 },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  iconButton: { width: 40, height: 40, justifyContent: 'center', alignItems: 'flex-start' },
  content: { flexGrow: 1, padding: 24 },
  
  creditCard: { backgroundColor: '#8A05BE', borderRadius: 16, padding: 24, marginBottom: 24, elevation: 8, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 },
  ccHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 },
  ccLogo: { color: '#FFF', fontSize: 16, fontWeight: 'bold', letterSpacing: 1 },
  ccChip: { fontSize: 32, marginBottom: 16 },
  ccNumber: { color: '#FFF', fontSize: 20, letterSpacing: 3, marginBottom: 24, fontFamily: 'monospace' },
  ccFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  ccLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 10, textTransform: 'uppercase', marginBottom: 4 },
  ccName: { color: '#FFF', fontSize: 14, fontWeight: 'bold', letterSpacing: 1 },

  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 16 },
  
  emptyBox: { alignItems: 'center', padding: 32, opacity: 0.7 },
  
  invoiceItem: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 16, borderWidth: 1, marginBottom: 12 },
  invoiceIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  invoiceMonth: { fontSize: 16, marginBottom: 2 },
  invoiceAmount: { fontSize: 16, fontWeight: 'bold', marginBottom: 2 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '80%' },
  modalDragIndicator: { width: 40, height: 4, backgroundColor: '#D1D5DB', borderRadius: 2, alignSelf: 'center', marginBottom: 24 },
});