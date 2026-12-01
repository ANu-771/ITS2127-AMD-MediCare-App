/**
 * Google OAuth Configuration Helper for MediCare+ (Expo SDK 58 + Firebase Auth)
 * Reads OAuth 2.0 Client IDs strictly from environment variables (never hardcoded or invented).
 * No OAuth client secrets are stored or used in the mobile application.
 */

import { Platform } from 'react-native';
import { makeRedirectUri } from 'expo-auth-session';

export interface GoogleOAuthConfigStatus {
  webClientId: string;
  androidClientId: string;
  iosClientId: string;
  redirectUri: string;
  activePlatform: string;
  missingEnvVar: string | null;
  isConfigured: boolean;
}

export function getGoogleOAuthConfig(): GoogleOAuthConfigStatus {
  const webClientId = (process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '').trim();
  const androidClientId = (process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || '').trim();
  const iosClientId = (process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || '').trim();

  const redirectUri = makeRedirectUri({
    scheme: 'medicare',
    native: 'com.medicare.app:/oauthredirect',
  });

  let missingEnvVar: string | null = null;
  if (Platform.OS === 'android' && !androidClientId) {
    missingEnvVar = 'EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID';
  } else if (Platform.OS === 'ios' && !iosClientId) {
    missingEnvVar = 'EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID';
  } else if (Platform.OS === 'web' && !webClientId) {
    missingEnvVar = 'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID';
  }

  return {
    webClientId,
    androidClientId,
    iosClientId,
    redirectUri,
    activePlatform: Platform.OS,
    missingEnvVar,
    isConfigured: missingEnvVar === null,
  };
}
