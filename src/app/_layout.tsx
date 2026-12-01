/**
 * Root Application Layout
 * Initializes Firebase Auth session listener, displays loading screen during
 * session restoration, and enforces route protection between (auth) and (tabs).
 */

import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme/colors';
import { Typography } from '@/constants/theme/typography';
import { Spacing } from '@/constants/theme/spacing';
import { BorderRadius } from '@/constants/theme/borderRadius';
import { useAuthStore } from '@/stores/authStore';

// Prevent splash screen auto-hiding until initial Firebase Auth state is restored
SplashScreen.preventAutoHideAsync().catch(() => {});

function AuthLoadingScreen() {
  return (
    <View style={styles.loadingContainer}>
      <View style={styles.logoCircle}>
        <Ionicons name="medkit" size={42} color={Colors.primary} />
      </View>
      <Text style={styles.brandTitle}>
        MediCare<Text style={styles.plusSign}>+</Text>
      </Text>
      <Text style={styles.tagline}>Your Health, Your Care.</Text>
      <ActivityIndicator
        size="large"
        color={Colors.primary}
        style={styles.spinner}
      />
      <Text style={styles.loadingText}>Restoring your secure session...</Text>
    </View>
  );
}

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const initializeAuthListener = useAuthStore((s) => s.initializeAuthListener);

  // Subscribe to Firebase onAuthStateChanged once on app mount
  useEffect(() => {
    const unsubscribe = initializeAuthListener();
    return () => {
      unsubscribe();
    };
  }, [initializeAuthListener]);

  // Hide native splash screen once initial auth check completes
  useEffect(() => {
    if (isInitialized) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [isInitialized]);

  // Enforce route protection once auth initialization finishes
  useEffect(() => {
    if (!isInitialized) return;

    const topSegment = segments[0];
    const inAuthGroup = topSegment === '(auth)';
    const inTabsGroup = topSegment === '(tabs)';

    if (isAuthenticated && (inAuthGroup || !topSegment)) {
      router.replace('/(tabs)');
    } else if (!isAuthenticated && inTabsGroup) {
      router.replace('/(auth)/login');
    }
  }, [isInitialized, isAuthenticated, segments, router]);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {!isInitialized ? (
        <AuthLoadingScreen />
      ) : (
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: Colors.background },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack>
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  logoCircle: {
    width: 84,
    height: 84,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryUltraLight,
    borderWidth: 2,
    borderColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  brandTitle: {
    fontSize: Typography.fontSizes.xxl,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  plusSign: {
    color: Colors.primary,
  },
  tagline: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  spinner: {
    marginTop: Spacing.xl,
    marginBottom: Spacing.sm,
  },
  loadingText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.text.muted,
  },
});
