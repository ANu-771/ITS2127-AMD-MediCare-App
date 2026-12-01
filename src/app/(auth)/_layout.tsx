/**
 * Authentication Stack Layout
 * Automatically redirects authenticated patients away from auth screens.
 */

import React from 'react';
import { Redirect, Stack } from 'expo-router';
import { Colors } from '@/constants/theme/colors';
import { useAuthStore } from '@/stores/authStore';

export default function AuthLayout() {
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  if (isInitialized && isAuthenticated) {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      <Stack.Screen name="forgot-password" />
    </Stack>
  );
}
