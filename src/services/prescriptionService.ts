/**
 * Prescription Service (Firebase Storage & Expo Image Picker)
 * Reusable client service for camera capture, gallery selection, and image uploads.
 */

import * as ImagePicker from 'expo-image-picker';

export const prescriptionService = {
  /**
   * Request device camera permissions and capture prescription image
   */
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

  /**
   * Select prescription from photo library
   */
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

  /**
   * Upload image URI to Firebase Storage and retrieve public download URL
   */
  async uploadPrescriptionImage(userId: string, imageUri: string): Promise<string> {
    // Scaffold ready for Firebase Storage upload in Phase 3
    return 'https://firebasestorage.googleapis.com/v0/b/placeholder/rx.jpg';
  },
};

export default prescriptionService;
