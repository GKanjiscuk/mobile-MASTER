import React from 'react';
import { Modal, View, Text, TouchableOpacity, TouchableWithoutFeedback } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useThemeColors } from '../../hooks/use-theme-colors';

interface CustomAlertProps {
  visible: boolean;
  title: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'confirm'; 
  onClose: () => void;
  onConfirm?: () => void; 
  confirmText?: string;
  cancelText?: string;
}

export function CustomAlert({ 
  visible, title, message, type, onClose, onConfirm, confirmText = "Confirmar", cancelText = "Cancelar" 
}: CustomAlertProps) {
  
  const colors = useThemeColors();


  const iconColors = {
    success: colors.primary,
    error: colors.danger,
    warning: '#FF9F0A', 
    confirm: colors.danger, 
  };


  const bgClasses = {
    success: 'bg-primary',
    error: 'bg-danger',
    warning: 'bg-[#FF9F0A]',
    confirm: 'bg-danger', 
  };

  const bgLightClasses = {
    success: 'bg-primary/20',
    error: 'bg-danger/20',
    warning: 'bg-[#FF9F0A]/20',
    confirm: 'bg-danger/20', 
  };

  const icons = {
    success: 'check-circle',
    error: 'x-circle',
    warning: 'alert-triangle',
    confirm: 'trash-2', 
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <TouchableWithoutFeedback onPress={onClose}>
        <View className="flex-1 justify-center items-center px-6" style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}>
          <TouchableWithoutFeedback>
            <View className="bg-surface w-full rounded-3xl p-6 items-center border border-border shadow-xl">
              
              <View className={`w-16 h-16 rounded-full items-center justify-center mb-4 ${bgLightClasses[type]}`}>
                {/* AQUI ESTAVA O ERRO! Trocámos className por color={} passando o HEX direto */}
                <Feather name={icons[type] as any} size={32} color={iconColors[type]} />
              </View>

              <Text className="text-text-main text-[20px] font-bold text-center mb-2">
                {title}
              </Text>
              
              <Text className="text-text-muted text-[14px] text-center mb-8">
                {message}
              </Text>

              {type === 'confirm' ? (
                <View className="flex-row gap-3 w-full">
                  <TouchableOpacity 
                    onPress={onClose}
                    className="flex-1 h-12 bg-background border border-border rounded-xl items-center justify-center"
                  >
                    <Text className="text-text-main font-bold">{cancelText}</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    onPress={onConfirm}
                    className={`flex-1 h-12 rounded-xl items-center justify-center ${bgClasses[type]}`}
                  >
                    <Text className="text-white font-bold">{confirmText}</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity 
                  onPress={onClose}
                  className={`w-full h-12 rounded-xl items-center justify-center ${bgClasses[type]}`}
                >
                  <Text className="text-white font-bold">Entendi</Text>
                </TouchableOpacity>
              )}
              
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}