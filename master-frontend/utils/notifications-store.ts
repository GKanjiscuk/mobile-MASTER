import AsyncStorage from '@react-native-async-storage/async-storage';

const NOTIFICATIONS_KEY = 'master_local_notifications';

export interface LocalNotification {
  id: string;
  title: string;
  message: string;
  date: string; // ISO String
  isRead: boolean;
  type: 'info' | 'warning' | 'success';
}

export const NotificationsStore = {
  // Ler todas as notificações
  async getAll(): Promise<LocalNotification[]> {
    try {
      const data = await AsyncStorage.getItem(NOTIFICATIONS_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Erro ao carregar notificações:', error);
      return [];
    }
  },

  // Adicionar uma nova notificação (útil para quando o Push ou SMS disparar)
  async add(title: string, message: string, type: 'info' | 'warning' | 'success' = 'info'): Promise<void> {
    try {
      const current = await this.getAll();
      const newNotification: LocalNotification = {
        id: Math.random().toString(36).substring(2, 9),
        title,
        message,
        date: new Date().toISOString(),
        isRead: false,
        type,
      };
      
      // Adiciona no início da lista (mais recentes primeiro)
      const updated = [newNotification, ...current];
      await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
    } catch (error) {
      console.error('Erro ao salvar notificação:', error);
    }
  },

  // Marcar todas como lidas
  async markAllAsRead(): Promise<void> {
    try {
      const current = await this.getAll();
      const updated = current.map(n => ({ ...n, isRead: true }));
      await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
    } catch (error) {
      console.error('Erro ao atualizar notificações:', error);
    }
  },

  // Limpar histórico
  async clearAll(): Promise<void> {
    try {
      await AsyncStorage.removeItem(NOTIFICATIONS_KEY);
    } catch (error) {
      console.error('Erro ao limpar notificações:', error);
    }
  }
};