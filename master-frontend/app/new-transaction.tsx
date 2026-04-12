import React, { useState, useCallback } from "react";
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  KeyboardAvoidingView, 
  Platform, 
  ScrollView,
  ActivityIndicator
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

export default function NewTransactionScreen() {
  const insets = useSafeAreaInsets();
  
  const [type, setType] = useState<"EXPENSE" | "INCOME">("EXPENSE");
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
      
      if (!response.ok) {
        throw new Error("Falha ao buscar categorias");
      }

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
                  
      const response = await apiFetch(`/categories/${categoryId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Erro ao excluir");
      }

      await fetchCategories();
    
      if (selectedCategory === categoryId) {
        setSelectedCategory(null);
      }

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

  const handleSave = async () => {
    const numericAmount = parseFloat(amountStr.replace(/\./g, "").replace(",", "."));
    
    if (numericAmount <= 0) return showAlert("Aviso", "O valor da transação deve ser maior que zero.", "warning");
    if (!description.trim()) return showAlert("Aviso", "Por favor, adicione uma descrição.", "warning");
    if (!selectedCategory) return showAlert("Aviso", "Por favor, selecione uma categoria.", "warning");

    setIsLoading(true);

    try {
      const token = await SecureStore.getItemAsync("master_jwt_token");
      const API_URL = process.env.EXPO_PUBLIC_API_URL;

      const payload = {
        type: type,
        amount: numericAmount,
        description: description.trim(),
        date: new Date().toISOString(),
        categoryId: selectedCategory,
        splitWithCount: 1 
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

      showAlert("Sucesso!", "Transação registada com sucesso.", "success", () => {
        setAlertConfig(prev => ({ ...prev, visible: false }));
        router.back();
      });

    } catch (error) {
      showAlert("Erro", "Não foi possível conectar ao servidor.", "error");
    } finally {
      setIsLoading(false);
    }
  };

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
          
          <View className="flex-row bg-[#1C1C1E] rounded-2xl p-1 mb-8 border border-[#2C2C2E]">
            <TouchableOpacity onPress={() => setType("EXPENSE")} className={`flex-1 py-3 rounded-xl items-center ${type === "EXPENSE" ? "bg-[#FF453A]/20" : ""}`}>
              <Text className={`text-[14px] font-bold ${type === "EXPENSE" ? "text-[#FF453A]" : "text-[#636366]"}`}>Despesa</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setType("INCOME")} className={`flex-1 py-3 rounded-xl items-center ${type === "INCOME" ? "bg-[#00D6BA]/20" : ""}`}>
              <Text className={`text-[14px] font-bold ${type === "INCOME" ? "text-[#00D6BA]" : "text-[#636366]"}`}>Receita</Text>
            </TouchableOpacity>
          </View>

          <View className="items-center mb-10">
            <Text className="text-[#636366] text-[12px] font-bold tracking-[1.5px] mb-2">VALOR</Text>
            <View className="flex-row items-center">
              <Text className={`text-[24px] font-bold mr-2 ${type === "EXPENSE" ? "text-[#FF453A]" : "text-[#00D6BA]"}`}>R$</Text>
              <TextInput
                value={amountStr}
                onChangeText={handleAmountChange}
                keyboardType="numeric"
                className={`text-[48px] font-extrabold tracking-tight ${type === "EXPENSE" ? "text-[#FF453A]" : "text-[#00D6BA]"}`}
                maxLength={10}
              />
            </View>
          </View>

          <Input label="Descrição" iconName="edit-2" placeholder="Ex: Almoço no shopping" value={description} onChangeText={setDescription} />

          <View className="mb-10 mt-2">
            <Text className="text-[#636366] text-[10px] font-semibold tracking-[1px] mb-3">CATEGORIA</Text>
            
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
      
      {/* Modal de Aviso Padrão */}
      <CustomAlert 
        visible={alertConfig.visible} 
        title={alertConfig.title} 
        message={alertConfig.message} 
        type={alertConfig.type} 
        onClose={alertConfig.onClose} 
      />

      {/* Modal de Confirmação de Exclusão */}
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