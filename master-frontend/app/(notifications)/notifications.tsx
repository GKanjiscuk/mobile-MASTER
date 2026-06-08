import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useThemeColors } from "../../hooks/use-theme-colors";
import { LocalNotification, NotificationsStore } from "../../utils/notifications-store";

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  
  const [notifications, setNotifications] = useState<LocalNotification[]>([]);

  // Carrega as notificações sempre que a tela é focada
  useFocusEffect(
    useCallback(() => {
      loadNotifications();
      // Marca como lidas ao entrar na tela
      NotificationsStore.markAllAsRead();
    }, [])
  );

  const loadNotifications = async () => {
    const data = await NotificationsStore.getAll();
    setNotifications(data);
  };

  const handleClearAll = async () => {
    await NotificationsStore.clearAll();
    setNotifications([]);
  };

  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleDateString("pt-BR", { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  };

  const renderItem = ({ item }: { item: LocalNotification }) => {
    const iconColor = item.type === 'warning' ? '#F59E0B' : item.type === 'success' ? '#10B981' : colors.primary;
    const iconName = item.type === 'warning' ? 'alert-circle' : item.type === 'success' ? 'check-circle' : 'bell';

    return (
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, opacity: item.isRead ? 0.7 : 1 }]}>
        <View style={[styles.iconWrapper, { backgroundColor: iconColor + '1A' }]}>
          <Feather name={iconName} size={20} color={iconColor} />
        </View>
        <View style={styles.cardContent}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: colors.textMain }]}>{item.title}</Text>
            <Text style={[styles.cardDate, { color: colors.textMuted }]}>{formatDate(item.date)}</Text>
          </View>
          <Text style={[styles.cardMessage, { color: colors.textMuted }]}>{item.message}</Text>
        </View>
        {!item.isRead && <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />}
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Feather name="arrow-left" size={24} color={colors.textMain} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textMain }]}>Notificações</Text>
        {notifications.length > 0 ? (
          <TouchableOpacity onPress={handleClearAll} style={styles.clearButton}>
            <Feather name="trash-2" size={20} color={colors.textMuted} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      {/* LISTA */}
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Feather name="bell-off" size={48} color={colors.textMuted} style={{ opacity: 0.5, marginBottom: 16 }} />
            <Text style={[styles.emptyTitle, { color: colors.textMain }]}>Nenhuma notificação</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
              Você está em dia! Avisaremos quando houver novidades.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 24, paddingVertical: 16,
  },
  backButton: { width: 40, alignItems: 'flex-start' },
  clearButton: { width: 40, alignItems: 'flex-end' },
  headerTitle: { fontSize: 20, fontWeight: 'bold' },
  listContent: { paddingHorizontal: 24, paddingBottom: 40, flexGrow: 1 },
  card: {
    flexDirection: 'row', padding: 16, borderRadius: 16, borderWidth: 1,
    marginBottom: 12, alignItems: 'flex-start',
  },
  iconWrapper: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center', marginRight: 16,
  },
  cardContent: { flex: 1 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  cardTitle: { fontSize: 16, fontWeight: '600', flex: 1 },
  cardDate: { fontSize: 12 },
  cardMessage: { fontSize: 14, lineHeight: 20 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, marginLeft: 12, marginTop: 6 },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: 100 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 8 },
  emptySubtitle: { fontSize: 14, textAlign: 'center', paddingHorizontal: 40 },
});