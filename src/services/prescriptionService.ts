import * as ImagePicker from 'expo-image-picker';

export const prescriptionService = {
  async capturePrescriptionFromCamera(): Promise<string | null> {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      return null;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]) {
      return null;
    }

    return result.assets[0].uri;
  },

  async pickPrescriptionFromGallery(): Promise<string | null> {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]) {
      return null;
    }

    return result.assets[0].uri;
  },

  async uploadPrescriptionImage(userId: string, imageUri: string): Promise<string> {
    // Scaffold ready for Firebase Storage upload in Phase 3
    return 'https://firebasestorage.googleapis.com/v0/b/placeholder/rx.jpg';
  },
};

export default prescriptionService;
