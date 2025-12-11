import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import { useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  StyleSheet
} from 'react-native';
import { Camera, X, RotateCcw } from 'lucide-react-native';
import { extractCardDetails } from '@/lib/ocr';

interface CardScannerProps {
  onCapture: (imageUri: string, details?: any) => void;
  onClose: () => void;
}

export default function CardScanner({ onCapture, onClose }: CardScannerProps) {
  const [facing, setFacing] = useState<CameraType>('back');
  const [permission, requestPermission] = useCameraPermissions();
  const [processingImage, setProcessingImage] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  if (Platform.OS === 'web') {
    return (
      <View style={{ flex: 1, backgroundColor: '#f5f5f5', alignItems: 'center', justifyContent: 'center', padding: 30 }}>
        <Camera size={48} color="#666" />
        <Text style={{ fontSize: 20, fontWeight: '600', color: '#333', marginTop: 20, marginBottom: 10, textAlign: 'center' }}>
          Camera scanning is not available on web
        </Text>
        <Text style={{ fontSize: 16, color: '#666', textAlign: 'center', marginBottom: 30 }}>
          Please use the manual entry form instead
        </Text>
        <TouchableOpacity style={{ backgroundColor: '#007AFF', paddingHorizontal: 40, paddingVertical: 16, borderRadius: 12 }} onPress={onClose}>
          <Text style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>Close</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!permission) {
    return (
      <View style={{ flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 16, color: '#fff', textAlign: 'center' }}>Loading camera...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={{ flex: 1, backgroundColor: '#f5f5f5', alignItems: 'center', justifyContent: 'center', padding: 30 }}>
        <Camera size={64} color="#007AFF" />
        <Text style={{ fontSize: 22, fontWeight: '700', color: '#333', marginTop: 20, marginBottom: 10 }}>Camera Permission Required</Text>
        <Text style={{ fontSize: 16, color: '#666', textAlign: 'center', marginBottom: 30, lineHeight: 24 }}>
          We need access to your camera to scan your card
        </Text>
        <TouchableOpacity
          style={{ backgroundColor: '#007AFF', paddingHorizontal: 40, paddingVertical: 16, borderRadius: 12, marginBottom: 12 }}
          onPress={requestPermission}>
          <Text style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>Grant Permission</Text>
        </TouchableOpacity>
        <TouchableOpacity style={{ paddingHorizontal: 40, paddingVertical: 16 }} onPress={onClose}>
          <Text style={{ color: '#007AFF', fontSize: 16, fontWeight: '600' }}>Cancel</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const toggleCameraFacing = () => {
    setFacing((current) => (current === 'back' ? 'front' : 'back'));
  };

  const takePicture = async () => {
    if (cameraRef.current) {
      try {
        setProcessingImage(true);
        const photo = await cameraRef.current.takePictureAsync({
          quality: 1,
          base64: false,
        });
        if (photo?.uri) {
          const details = await extractCardDetails(photo.uri);
          onCapture(photo.uri, details);
        }
      } catch (error) {
        console.error('Error taking picture:', error);
      } finally {
        setProcessingImage(false);
      }
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <CameraView ref={cameraRef} style={{ flex: 1 }} facing={facing}>
      </CameraView>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'transparent' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 50, paddingHorizontal: 20, paddingBottom: 20 }}>
          <TouchableOpacity
            style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0, 0, 0, 0.3)', borderRadius: 20 }}
            onPress={onClose}>
            <X size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={{ fontSize: 18, fontWeight: '600', color: '#fff' }}>Scan Card</Text>
          <TouchableOpacity
            style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0, 0, 0, 0.3)', borderRadius: 20 }}
            onPress={toggleCameraFacing}>
            <RotateCcw size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        <View style={{ flex: 1, marginHorizontal: 30, marginVertical: 80, borderWidth: 2, borderColor: 'rgba(255, 255, 255, 0.5)', borderRadius: 12, position: 'relative' }}>
          <View style={{ position: 'absolute', width: 30, height: 30, borderColor: '#fff', top: -2, left: -2, borderTopWidth: 4, borderLeftWidth: 4 }} />
          <View style={{ position: 'absolute', width: 30, height: 30, borderColor: '#fff', top: -2, right: -2, borderTopWidth: 4, borderRightWidth: 4 }} />
          <View style={{ position: 'absolute', width: 30, height: 30, borderColor: '#fff', bottom: -2, left: -2, borderBottomWidth: 4, borderLeftWidth: 4 }} />
          <View style={{ position: 'absolute', width: 30, height: 30, borderColor: '#fff', bottom: -2, right: -2, borderBottomWidth: 4, borderRightWidth: 4 }} />
        </View>

        <View style={{ paddingHorizontal: 30, paddingVertical: 20, alignItems: 'center' }}>
          <Text style={{ fontSize: 16, color: '#fff', textAlign: 'center', fontWeight: '500' }}>
            Position your card within the frame
          </Text>
        </View>

        <View style={{ paddingBottom: 40, alignItems: 'center' }}>
          <TouchableOpacity
            style={[
              { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255, 255, 255, 0.3)', alignItems: 'center', justifyContent: 'center' },
              processingImage && { opacity: 0.6 },
            ]}
            onPress={takePicture}
            disabled={processingImage}>
            {processingImage ? (
              <ActivityIndicator color="#007AFF" size="large" />
            ) : (
              <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: '#fff' }} />
            )}
          </TouchableOpacity>
          {processingImage && (
            <Text style={{ color: '#fff', marginTop: 16, fontSize: 14, fontWeight: '500' }}>
              Scanning card...
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 20,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  cardFrame: {
    flex: 1,
    marginHorizontal: 30,
    marginVertical: 80,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    borderRadius: 12,
    position: 'relative',
  },
  cardFrameCorner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: '#fff',
    top: -2,
    left: -2,
    borderTopWidth: 4,
    borderLeftWidth: 4,
  },
  cardFrameCornerTopRight: {
    left: undefined,
    right: -2,
    borderLeftWidth: 0,
    borderRightWidth: 4,
  },
  cardFrameCornerBottomLeft: {
    top: undefined,
    bottom: -2,
    borderTopWidth: 0,
    borderBottomWidth: 4,
  },
  cardFrameCornerBottomRight: {
    top: undefined,
    bottom: -2,
    left: undefined,
    right: -2,
    borderTopWidth: 0,
    borderLeftWidth: 0,
    borderRightWidth: 4,
    borderBottomWidth: 4,
  },
  instructions: {
    paddingHorizontal: 30,
    paddingVertical: 20,
    alignItems: 'center',
  },
  instructionsText: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
    fontWeight: '500',
  },
  controls: {
    paddingBottom: 40,
    alignItems: 'center',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureButtonInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#fff',
  },
  captureButtonDisabled: {
    opacity: 0.6,
  },
  processingText: {
    color: '#fff',
    marginTop: 16,
    fontSize: 14,
    fontWeight: '500',
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  permissionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#333',
    marginTop: 20,
    marginBottom: 10,
  },
  permissionMessage: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 24,
  },
  permissionButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 40,
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  permissionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    paddingHorizontal: 40,
    paddingVertical: 16,
  },
  cancelButtonText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
  },
  message: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
  },
  webWarning: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  webWarningText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginTop: 20,
    marginBottom: 10,
    textAlign: 'center',
  },
  webWarningSubtext: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
  },
  closeButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 40,
    paddingVertical: 16,
    borderRadius: 12,
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
