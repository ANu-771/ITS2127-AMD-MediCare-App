/**
 * Reusable Continue with Google Button
 * Uses expo-auth-session/providers/google + Firebase GoogleAuthProvider credential sign-in.
 * Safely guards against unconfigured OAuth Client IDs without inventing credentials.
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  View,
  Alert,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme/colors';
import { Typography } from '@/constants/theme/typography';
import { Spacing } from '@/constants/theme/spacing';
import { BorderRadius } from '@/constants/theme/borderRadius';
import { Shadows } from '@/constants/theme/shadows';
import { useAuthStore } from '@/stores/authStore';
import {
  getGoogleOAuthConfig,
  type GoogleOAuthConfigStatus,
} from '@/services/googleAuthConfig';

WebBrowser.maybeCompleteAuthSession();

interface GoogleSignInButtonProps {
  disabled?: boolean;
  onSuccess?: () => void;
  onNotice?: (message: string) => void;
}

interface ConfiguredGoogleButtonProps extends GoogleSignInButtonProps {
  oauthConfig: GoogleOAuthConfigStatus;
}

const ConfiguredGoogleButton: React.FC<ConfiguredGoogleButtonProps> = ({
  oauthConfig,
  disabled = false,
  onSuccess,
  onNotice,
}) => {
  const { loginWithGoogle, isLoading, setError } = useAuthStore();
  const [isPrompting, setIsPrompting] = useState(false);
  const handledTokenRef = useRef<string | null>(null);

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest(
    {
      webClientId: oauthConfig.webClientId || undefined,
      androidClientId: oauthConfig.androidClientId || undefined,
      iosClientId: oauthConfig.iosClientId || undefined,
      redirectUri: oauthConfig.redirectUri,
      selectAccount: true,
    },
    {
      scheme: 'medicare',
      native: 'com.medicare.app:/oauthredirect',
    }
  );

  useEffect(() => {
    if (!response) return;

    if (response.type === 'success') {
      const idToken =
        response.params?.id_token || response.authentication?.idToken;

      if (!idToken) {
        setError('Google sign-in did not return an ID token. Verify your Google OAuth Client ID configuration.');
        return;
      }

      if (handledTokenRef.current === idToken) {
        return;
      }
      handledTokenRef.current = idToken;

      loginWithGoogle(idToken).then((ok) => {
        if (ok) {
          onSuccess?.();
        }
      });
    } else if (response.type === 'cancel' || response.type === 'dismiss') {
      onNotice?.('Google sign-in was cancelled.');
    } else if (response.type === 'error') {
      setError(
        response.error?.message ||
          'Google authentication could not be completed. Please try again.'
      );
    }
  }, [response, loginWithGoogle, onNotice, onSuccess, setError]);

  const handlePress = async () => {
    if (disabled || isLoading || isPrompting || !request) return;
    handledTokenRef.current = null;
    setIsPrompting(true);
    try {
      await promptAsync();
    } catch {
      setError('Unable to open Google sign-in. Please check your browser and network.');
    } finally {
      setIsPrompting(false);
    }
  };

  const busy = isLoading || isPrompting;

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={handlePress}
      disabled={disabled || busy || !request}
      style={[styles.button, (disabled || busy || !request) && styles.disabled]}
      accessibilityRole="button"
      accessibilityLabel="Continue with Google"
    >
      {busy ? (
        <ActivityIndicator size="small" color={Colors.primary} />
      ) : (
        <View style={styles.content}>
          <Ionicons name="logo-google" size={20} color="#DB4437" />
          <Text style={styles.text}>Continue with Google</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  disabled = false,
  onSuccess,
  onNotice,
}) => {
  const oauthConfig = getGoogleOAuthConfig();

  if (oauthConfig.isConfigured) {
    return (
      <ConfiguredGoogleButton
        oauthConfig={oauthConfig}
        disabled={disabled}
        onSuccess={onSuccess}
        onNotice={onNotice}
      />
    );
  }

  const handleUnconfiguredPress = () => {
    const setupMessage =
      `Google OAuth Client ID (${oauthConfig.missingEnvVar}) is not configured in .env yet.\n\n` +
      `To enable Google Sign-In on ${oauthConfig.activePlatform}:\n` +
      `1. Create an OAuth 2.0 Client ID in Google Cloud Console.\n` +
      `2. Add ${oauthConfig.missingEnvVar}=<client-id> to your .env file.\n` +
      `3. Register redirect URI: ${oauthConfig.redirectUri}`;

    onNotice?.(setupMessage);
    Alert.alert('Google OAuth Setup Required', setupMessage);
  };

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={handleUnconfiguredPress}
      disabled={disabled}
      style={[styles.button, disabled && styles.disabled]}
      accessibilityRole="button"
      accessibilityLabel="Continue with Google"
    >
      <View style={styles.content}>
        <Ionicons name="logo-google" size={20} color="#DB4437" />
        <Text style={styles.text}>Continue with Google</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border.default,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    ...Shadows.sm,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  text: {
    fontSize: Typography.fontSizes.base,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.text.primary,
  },
  disabled: {
    opacity: 0.6,
  },
});

export default GoogleSignInButton;
