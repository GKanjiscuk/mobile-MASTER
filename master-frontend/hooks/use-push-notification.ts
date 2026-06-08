import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { useEffect } from "react";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,  // ✅ campo obrigatório na versão atual
    shouldShowList: true,    // ✅ campo obrigatório na versão atual
  }),
});

export function usePushNotifications() {
  useEffect(() => {
    registerForPushNotifications();
  }, []);

  const registerForPushNotifications = async () => {
    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== "granted") {
        console.log("[Push] Permissão negada pelo utilizador.");
        return;
      }

      const tokenData = await Notifications.getExpoPushTokenAsync();
      const expoPushToken = tokenData.data;
      console.log("[Push] Token obtido:", expoPushToken);

      await saveTokenToBackend(expoPushToken);

    } catch (error) {
      console.error("[Push] Erro ao registar notificações:", error);
    }
  };

  const saveTokenToBackend = async (token: string) => {
    try {
      const jwt = await SecureStore.getItemAsync("master_jwt_token");
      const API_URL = process.env.EXPO_PUBLIC_API_URL;

      const response = await fetch(`${API_URL}/users/push-token`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${jwt}`,
        },
        body: JSON.stringify({ token }),
      });

      if (response.ok) {
        console.log("[Push] Token salvo no backend com sucesso!");
      } else {
        console.warn("[Push] Falha ao salvar token no backend:", response.status);
      }
    } catch (error) {
      console.error("[Push] Erro ao enviar token para o backend:", error);
    }
  };
}