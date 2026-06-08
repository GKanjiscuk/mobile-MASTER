import React, { useRef, useState, useMemo } from "react";
import { View, Text, TouchableOpacity, Modal, ActivityIndicator, Vibration, StyleSheet } from "react-native";
import { CameraView } from "expo-camera";
import { Feather } from "@expo/vector-icons";
import { useIsFocused } from "@react-navigation/native";
import TextRecognition from "@react-native-ml-kit/text-recognition";
import { useThemeColors } from "../../hooks/use-theme-colors";

interface OCRProps { visible: boolean; scanned: boolean; onClose: () => void; onBarcodeScanned: (result: { type: string; data: string }) => void; onOCRExtracted: (maxValue: number) => void; onError: (message: string) => void; }

export function OCRScanner({ visible, scanned, onClose, onBarcodeScanned, onOCRExtracted, onError }: OCRProps) {
  const cameraRef = useRef<CameraView>(null);
  const [isProcessingReceipt, setIsProcessingReceipt] = useState(false);
  const isFocused = useIsFocused();
  const colors = useThemeColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const processReceiptOCR = async () => {
    if (!cameraRef.current) return;
    setIsProcessingReceipt(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.5 });
      if (!photo) throw new Error("Falha ao capturar imagem");
      const result = await TextRecognition.recognize(photo.uri);
      const moneyRegex = /\b\d{1,3}(?:\.\d{3})*,\d{2}\b/g;
      const matches = result.text.match(moneyRegex);
      if (!matches || matches.length === 0) return onError("Nenhum valor encontrado. Tente focar melhor.");
      const values = matches.map(m => parseFloat(m.replace(/\./g, '').replace(',', '.')));
      const maxValue = Math.max(...values);
      if (maxValue > 0) { Vibration.vibrate([0, 100, 100]); onOCRExtracted(maxValue); } 
      else onError("Nenhum valor válido encontrado.");
    } catch (error) { onError("Falha ao processar a leitura do cupom."); } 
    finally { setIsProcessingReceipt(false); }
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Feather name="x" size={20} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Ler Cupom / Boleto</Text>
          <View style={{ width: 40 }} />
        </View>

        {isFocused && visible && (
          <CameraView ref={cameraRef} style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ["qr", "codabar", "code39", "code93", "code128", "ean13", "ean8", "itf14", "upc_e", "upc_a", "pdf417", "aztec", "datamatrix"] }} onBarcodeScanned={scanned ? undefined : onBarcodeScanned}>
            <View style={styles.cameraContent}>
              <View style={styles.focusFrame} />
              <View style={styles.bottomSection}>
                <View style={styles.instructionsBox}>
                  <Text style={styles.instructionsTitle}>Aproxime de um Boleto, Pix ou Cupom</Text>
                  <Text style={styles.instructionsDesc}>Códigos de barras são lidos automaticamente. Para cupons fiscais, clique no botão abaixo.</Text>
                </View>
                <TouchableOpacity onPress={processReceiptOCR} disabled={isProcessingReceipt} style={[styles.ocrBtn, isProcessingReceipt && { opacity: 0.5 }]}>
                  {isProcessingReceipt ? <ActivityIndicator color="#FFF" /> : (
                    <>
                      <Feather name="file-text" size={20} color="#FFF" />
                      <Text style={styles.ocrBtnText}>Extrair Valor do Cupom (OCR)</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </CameraView>
        )}
      </View>
    </Modal>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#000' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 64, paddingBottom: 16, backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 20, position: 'absolute', top: 0, width: '100%' },
  closeBtn: { width: 40, height: 40, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
  cameraContent: { flex: 1, alignItems: 'center', justifyContent: 'space-between', paddingBottom: 48, paddingTop: 128 },
  focusFrame: { width: '85%', height: 144, borderWidth: 4, borderColor: colors.primary, borderRadius: 16, backgroundColor: 'transparent' },
  bottomSection: { width: '100%', paddingHorizontal: 24 },
  instructionsBox: { backgroundColor: 'rgba(0,0,0,0.8)', paddingHorizontal: 24, paddingVertical: 16, borderRadius: 16, alignItems: 'center', marginBottom: 16 },
  instructionsTitle: { color: '#FFF', fontSize: 15, fontWeight: 'bold', textAlign: 'center', marginBottom: 4 },
  instructionsDesc: { color: '#D1D5DB', fontSize: 12, textAlign: 'center' },
  ocrBtn: { width: '100%', height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', backgroundColor: colors.primary, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 5, elevation: 5 },
  ocrBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold', marginLeft: 8, letterSpacing: 0.5 },
});