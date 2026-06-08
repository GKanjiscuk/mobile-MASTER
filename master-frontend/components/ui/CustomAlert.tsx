import React, { useMemo } from 'react';
import { Modal, View, Text, TouchableOpacity, TouchableWithoutFeedback, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useThemeColors } from '../../hooks/use-theme-colors';

interface CustomAlertProps { visible: boolean; title: string; message: string; type: 'success' | 'error' | 'warning' | 'confirm'; onClose: () => void; onConfirm?: () => void; confirmText?: string; cancelText?: string; }

export function CustomAlert({ visible, title, message, type, onClose, onConfirm, confirmText = "Confirmar", cancelText = "Cancelar" }: CustomAlertProps) {
  const colors = useThemeColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const config = {
    success: { color: colors.primary, icon: 'check-circle' },
    error: { color: colors.danger, icon: 'x-circle' },
    warning: { color: '#FF9F0A', icon: 'alert-triangle' },
    confirm: { color: colors.danger, icon: 'trash-2' },
  };

  const activeConfig = config[type];

  return (
    <Modal visible={visible} transparent animationType="fade">
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.content}>
              <View style={[styles.iconWrapper, { backgroundColor: activeConfig.color + '20' }]}>
                <Feather name={activeConfig.icon as any} size={32} color={activeConfig.color} />
              </View>
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.message}>{message}</Text>
              
              {type === 'confirm' ? (
                <View style={styles.buttonRow}>
                  <TouchableOpacity onPress={onClose} style={styles.cancelButton}>
                    <Text style={styles.cancelText}>{cancelText}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={onConfirm} style={[styles.confirmButton, { backgroundColor: activeConfig.color }]}>
                    <Text style={styles.confirmText}>{confirmText}</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity onPress={onClose} style={[styles.fullButton, { backgroundColor: activeConfig.color }]}>
                  <Text style={styles.confirmText}>Entendi</Text>
                </TouchableOpacity>
              )}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24, backgroundColor: 'rgba(0,0,0,0.6)' },
  content: { backgroundColor: colors.surface, width: '100%', borderRadius: 24, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: colors.border, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 10 },
  iconWrapper: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  title: { color: colors.textMain, fontSize: 20, fontWeight: 'bold', textAlign: 'center', marginBottom: 8 },
  message: { color: colors.textMuted, fontSize: 14, textAlign: 'center', marginBottom: 32 },
  buttonRow: { flexDirection: 'row', gap: 12, width: '100%' },
  cancelButton: { flex: 1, height: 48, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cancelText: { color: colors.textMain, fontWeight: 'bold' },
  confirmButton: { flex: 1, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  confirmText: { color: '#FFFFFF', fontWeight: 'bold' },
  fullButton: { width: '100%', height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});