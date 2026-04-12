import React from 'react';
import { Modal, View, Text, TouchableOpacity, TouchableWithoutFeedback } from 'react-native';
import { Feather } from '@expo/vector-icons';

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
  
  
  const colors = {
    success: '#00D6BA',
    error: '#FF453A',
    warning: '#FF9F0A',
    confirm: '#FF453A', 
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
        <View className="flex-1 justify-center items-center px-6" style={{ backgroundColor: 'rgba(0,0,0,0.7)' }}>
          <TouchableWithoutFeedback>
            <View className="bg-[#1C1C1E] w-full rounded-3xl p-6 items-center border border-[#2C2C2E]">
              
              <View className="w-16 h-16 rounded-full items-center justify-center mb-4" style={{ backgroundColor: `${colors[type]}20` }}>
                <Feather name={icons[type] as any} size={32} color={colors[type]} />
              </View>

              <Text className="text-[#E5E5EA] text-[20px] font-bold text-center mb-2">
                {title}
              </Text>
              
              <Text className="text-[#636366] text-[14px] text-center mb-8">
                {message}
              </Text>

              {/* Se for modo de confirmação, mostra 2 botões. Se não, mostra 1. */}
              {type === 'confirm' ? (
                <View className="flex-row gap-3 w-full">
                  <TouchableOpacity 
                    onPress={onClose}
                    className="flex-1 h-12 bg-[#2C2C2E] rounded-xl items-center justify-center"
                  >
                    <Text className="text-[#E5E5EA] font-bold">{cancelText}</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    onPress={onConfirm}
                    className="flex-1 h-12 rounded-xl items-center justify-center"
                    style={{ backgroundColor: colors[type] }}
                  >
                    <Text className="text-[#0D0D0D] font-bold">{confirmText}</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity 
                  onPress={onClose}
                  className="w-full h-12 rounded-xl items-center justify-center"
                  style={{ backgroundColor: colors[type] }}
                >
                  <Text className="text-[#0D0D0D] font-bold">Entendi</Text>
                </TouchableOpacity>
              )}
              
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}