/**
 * Patient Profile & Settings Screen (Tab)
 */

import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme/colors';
import { Typography } from '@/constants/theme/typography';
import { Spacing } from '@/constants/theme/spacing';
import { BorderRadius } from '@/constants/theme/borderRadius';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { useAuthStore } from '@/stores/authStore';
import { SamplePatients, SriLankanEmergencyContacts } from '@/constants/localization';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const patient = user || SamplePatients.primary;

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of MediCare+?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => {
          logout();
          router.replace('/');
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Profile Card */}
        <Card variant="elevated" style={styles.profileHeaderCard}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={40} color={Colors.primary} />
            </View>
            <TouchableOpacity style={styles.cameraBadge}>
              <Ionicons name="camera" size={14} color={Colors.text.inverse} />
            </TouchableOpacity>
          </View>

          <Text style={styles.userName}>{patient.fullName}</Text>
          <Text style={styles.userEmail}>{patient.email}</Text>

          <View style={styles.quickTagsRow}>
            <Badge label={`Blood: ${patient.bloodGroup || 'B+'}`} variant="info" />
            <Badge label="Age: 34" variant="neutral" />
            <Badge label="Colombo, Sri Lanka" variant="neutral" />
          </View>
        </Card>

        {/* Medical Information Section */}
        <Text style={styles.sectionTitle}>Medical Summary</Text>

        <Card variant="outlined" style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Ionicons name="warning-outline" size={20} color={Colors.status.warning} />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Allergies</Text>
              <Text style={styles.infoValue}>Penicillin, Sulfonamides</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Ionicons name="fitness-outline" size={20} color={Colors.primary} />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Chronic Conditions</Text>
              <Text style={styles.infoValue}>Hypertension, Mild Asthma</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Ionicons name="location-outline" size={20} color={Colors.primaryDark} />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>City & Province</Text>
              <Text style={styles.infoValue}>Colombo 03, Western Province</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Ionicons name="call-outline" size={20} color={Colors.secondary} />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Personal Emergency Contact</Text>
              <Text style={styles.infoValue}>Nirmala Perera (Spouse) • +94 71 890 1234</Text>
            </View>
          </View>
        </Card>

        {/* Sri Lankan National Emergency Services Card */}
        <Text style={styles.sectionTitle}>National Health Helplines (Sri Lanka)</Text>

        <Card variant="tinted" style={styles.emergencyCard}>
          <View style={styles.emergencyRow}>
            <Ionicons name="shield-checkmark" size={24} color={Colors.primaryDark} />
            <View style={styles.emergencyInfo}>
              <Text style={styles.emergencyTitle}>1990 Suwa Seriya Ambulance</Text>
              <Text style={styles.emergencySub}>Islandwide Free Pre-Hospital Emergency Care</Text>
            </View>
            <Badge label="Dial 1990" variant="success" />
          </View>
        </Card>

        {/* App Settings & Preferences */}
        <Text style={styles.sectionTitle}>Preferences</Text>

        <Card variant="outlined" style={styles.menuCard}>
          <TouchableOpacity style={styles.menuItem}>
            <Ionicons name="notifications-outline" size={20} color={Colors.text.secondary} />
            <Text style={styles.menuText}>Notification Settings</Text>
            <Ionicons name="chevron-forward" size={18} color={Colors.text.muted} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.menuItem}>
            <Ionicons name="document-text-outline" size={20} color={Colors.text.secondary} />
            <Text style={styles.menuText}>Export Full Health History (PDF)</Text>
            <Ionicons name="chevron-forward" size={18} color={Colors.text.muted} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.menuItem}>
            <Ionicons name="shield-checkmark-outline" size={20} color={Colors.text.secondary} />
            <Text style={styles.menuText}>Privacy & Data Protection</Text>
            <Ionicons name="chevron-forward" size={18} color={Colors.text.muted} />
          </TouchableOpacity>
        </Card>

        {/* Sign Out Button */}
        <Button
          title="Sign Out"
          onPress={handleSignOut}
          variant="outline"
          size="lg"
          icon={<Ionicons name="log-out-outline" size={20} color={Colors.status.error} />}
          textStyle={{ color: Colors.status.error }}
          style={styles.signOutButton}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.backgroundSecondary,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  profileHeaderCard: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    marginBottom: Spacing.lg,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: Spacing.md,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryUltraLight,
    borderWidth: 2,
    borderColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: Colors.primary,
    width: 26,
    height: 26,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.background,
  },
  userName: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  userEmail: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  quickTagsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  sectionTitle: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
    marginBottom: Spacing.sm,
    marginTop: Spacing.sm,
  },
  infoCard: {
    marginBottom: Spacing.md,
    padding: Spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.muted,
  },
  infoValue: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.medium,
    color: Colors.text.primary,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border.light,
    marginVertical: Spacing.sm,
  },
  menuCard: {
    marginBottom: Spacing.xl,
    padding: Spacing.xs,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    gap: Spacing.md,
  },
  menuText: {
    flex: 1,
    fontSize: Typography.fontSizes.sm,
    color: Colors.text.primary,
    fontWeight: Typography.fontWeights.medium,
  },
  signOutButton: {
    borderColor: Colors.status.error,
    marginBottom: Spacing.xl,
  },
  emergencyCard: {
    marginBottom: Spacing.lg,
  },
  emergencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  emergencyInfo: {
    flex: 1,
  },
  emergencyTitle: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  emergencySub: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
});
