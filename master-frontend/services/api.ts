import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";

export async function apiFetch(endpoint: string, options: RequestInit = {}) {
  const token = await SecureStore.getItemAsync("master_jwt_token");
  const API_URL = process.env.EXPO_PUBLIC_API_URL;

  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401 || response.status === 403) {
    console.warn("Sessão inválida. Executando logout global...");
    await SecureStore.deleteItemAsync("master_jwt_token");

    try {
      if (router && typeof router.replace === "function") {
        router.replace("/login");
      }
    } catch (err) {
      console.warn(
        "router.replace falhou — contexto de navegação indisponível",
        err,
      );
    }

    throw new Error("Sessão expirada");
  }

  return response;
}
