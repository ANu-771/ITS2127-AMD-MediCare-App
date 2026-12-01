/**
 * MediCare+ Entry Screen
 * Welcome screen guiding unauthenticated patients to Sign In or Create Account.
 * Automatically redirects authenticated patients to the main dashboard.
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme/colors';
import { Typography } from '@/constants/theme/typography';
import { Spacing } from '@/constants/theme/spacing';
import { BorderRadius } from '@/constants/theme/borderRadius';
import { Button } from '@/components/common/Button';
import { useAuthStore } from '@/stores/authStore';

export default function EntryScreen() {
  const router = useRouter();
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  if (isInitialized && isAuthenticated) {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Brand Icon & Heading */}
        <View style={styles.brandContainer}>
          <View style={styles.iconCircle}>
            <Ionicons name="medkit" size={48} color={Colors.primary} />
          </View>
          <Text style={styles.brandTitle}>
            MediCare<Text style={styles.plusSign}>+</Text>
          </Text>
          <Text style={styles.tagline}>Your Health, Your Care.</Text>
        </View>

        {/* Feature Highlights */}
        <View style={styles.featuresContainer}>
          <View style={styles.featureItem}>
            <View style={styles.featureIcon}>
              <Ionicons name="notifications-outline" size={20} color={Colors.primary} />
            </View>
            <View style={styles.featureTextContainer}>
              <Text style={styles.featureTitle}>Medicine Reminders</Text>
              <Text style={styles.featureSubtitle}>Never miss a dose with automated scheduled alerts.</Text>
            </View>
          </View>

          <View style={styles.featureItem}>
            <View style={styles.featureIcon}>
              <Ionicons name="heart-outline" size={20} color={Colors.primary} />
            </View>
            <View style={styles.featureTextContainer}>
              <Text style={styles.featureTitle}>Vitals Tracking</Text>
              <Text style={styles.featureSubtitle}>Log blood pressure, glucose, and health trends.</Text>
            </View>
          </View>

          <View style={styles.featureItem}>
            <View style={styles.featureIcon}>
              <Ionicons name="shield-checkmark-outline" size={20} color={Colors.primary} />
            </View>
            <View style={styles.featureTextContainer}>
              <Text style={styles.featureTitle}>Private Patient Cloud</Text>
              <Text style={styles.featureSubtitle}>Your medical profile protected by Firebase security rules.</Text>
            </View>
          </View>
        </View>

        {/* Navigation Action Buttons */}
        <View style={styles.actionContainer}>
          <Button
            title="Sign In to Your Account"
            onPress={() => router.push('/(auth)/login')}
            variant="primary"
            size="lg"
            icon={<Ionicons name="log-in-outline" size={20} color={Colors.text.inverse} />}
          />
          <Button
            title="Create Patient Account"
            onPress={() => router.push('/(auth)/register')}
            variant="outline"
            size="lg"
            icon={<Ionicons name="person-add-outline" size={20} color={Colors.primaryDark} />}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.xxl,
    justifyContent: 'space-between',
    paddingVertical: Spacing.xl,
  },
  brandContainer: {
    alignItems: 'center',
    marginTop: Spacing.xl,
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryUltraLight,
    borderWidth: 2,
    borderColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  brandTitle: {
    fontSize: Typography.fontSizes.xxxl,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
    letterSpacing: -0.5,
  },
  plusSign: {
    color: Colors.primary,
  },
  tagline: {
    fontSize: Typography.fontSizes.base,
    color: Colors.text.secondary,
    marginTop: Spacing.xs,
  },
  featuresContainer: {
    gap: Spacing.lg,
    marginVertical: Spacing.xl,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryUltraLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  featureTextContainer: {
    flex: 1,
  },
  featureTitle: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.text.primary,
  },
  featureSubtitle: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  actionContainer: {
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
});
