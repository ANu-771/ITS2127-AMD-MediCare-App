import React, { useEffect } from 'react';
import { ActivityIndicator, AppState, StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme/colors';
import { Typography } from '@/constants/theme/typography';
import { Spacing } from '@/constants/theme/spacing';
import { BorderRadius } from '@/constants/theme/borderRadius';
import { notificationService } from '@/services/notificationService';
import { useAuthStore } from '@/stores/authStore';
import { useAppointmentStore } from '@/stores/appointmentStore';
import { useMedicationStore } from '@/stores/medicationStore';

// Keep splash screen visible until auth state is checked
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
  const uid = useAuthStore((s) => s.firebaseUser?.uid || s.profile?.uid || '');
  const initializeAuthListener = useAuthStore((s) => s.initializeAuthListener);
  const syncOnForeground = useMedicationStore((s) => s.syncOnForeground);
  const setPendingNotificationMedicineId = useMedicationStore(
    (s) => s.setPendingNotificationMedicineId
  );
  const syncAppointmentsOnForeground = useAppointmentStore(
    (s) => s.syncOnForeground
  );
  const setPendingNotificationAppointmentId = useAppointmentStore(
    (s) => s.setPendingNotificationAppointmentId
  );

  // Listen for Firebase auth changes on startup
  useEffect(() => {
    const unsubscribe = initializeAuthListener();
    return () => {
      unsubscribe();
    };
  }, [initializeAuthListener]);

  // Hide splash screen after auth check finishes
  useEffect(() => {
    if (isInitialized) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [isInitialized]);

  // Redirect users based on login state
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

  // Refresh overdue missed doses and 7-day reminders when returning to foreground
  useEffect(() => {
    if (!isInitialized || !isAuthenticated || !uid) return;
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        syncOnForeground(uid);
        syncAppointmentsOnForeground(uid);
      }
    });
    return () => {
      sub.remove();
    };
  }, [
    isInitialized,
    isAuthenticated,
    uid,
    syncOnForeground,
    syncAppointmentsOnForeground,
  ]);

  // Open the relevant medicine or appointment when a reminder notification is tapped
  useEffect(() => {
    if (!isInitialized || !isAuthenticated) return;

    notificationService.getInitialNotificationData().then((data) => {
      if (data?.appointmentId) {
        setPendingNotificationAppointmentId(data.appointmentId);
        router.push('/(tabs)/appointments');
      } else if (data?.medicineId) {
        setPendingNotificationMedicineId(data.medicineId);
        router.push('/(tabs)/medicines');
      }
    });

    const unsubscribe = notificationService.subscribeToNotifications(
      () => {},
      (data) => {
        if (data?.appointmentId) {
          setPendingNotificationAppointmentId(data.appointmentId);
          router.push('/(tabs)/appointments');
        } else if (data?.medicineId) {
          setPendingNotificationMedicineId(data.medicineId);
          router.push('/(tabs)/medicines');
        }
      }
    );

    return unsubscribe;
  }, [
    isInitialized,
    isAuthenticated,
    router,
    setPendingNotificationMedicineId,
    setPendingNotificationAppointmentId,
  ]);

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
