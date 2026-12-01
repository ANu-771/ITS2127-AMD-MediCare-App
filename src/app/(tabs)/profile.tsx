/**
 * Patient Profile & Settings Screen (Protected Tab)
 * Displays the authenticated patient's Cloud Firestore profile (users/{uid}),
 * email verification status, Sri Lankan emergency contacts, profile editing, and Sign Out.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme/colors';
import { Typography } from '@/constants/theme/typography';
import { Spacing } from '@/constants/theme/spacing';
import { BorderRadius } from '@/constants/theme/borderRadius';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { useAuthStore } from '@/stores/authStore';
import { authValidation } from '@/services/authService';
import type { BloodGroup, Gender } from '@/types/auth';

const GENDER_OPTIONS: { label: string; value: Gender }[] = [
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
  { label: 'Other', value: 'other' },
  { label: 'Prefer not to say', value: 'prefer_not_to_say' },
];

const BLOOD_GROUPS: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function formatGenderLabel(gender: Gender | null | undefined): string {
  if (!gender) return 'Not set';
  const match = GENDER_OPTIONS.find((g) => g.value === gender);
  return match ? match.label : 'Not set';
}

function formatTimestamp(isoString: string | null | undefined): string {
  if (!isoString) return 'Not available';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  const day = String(parsed.getDate()).padStart(2, '0');
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const year = parsed.getFullYear();
  return `${day}/${month}/${year}`;
}

export default function ProfileScreen() {
  const router = useRouter();
  const {
    firebaseUser,
    profile,
    isLoading,
    error,
    clearError,
    logout,
    updatePatientProfile,
    refreshProfile,
    resendVerificationEmail,
    refreshVerificationStatus,
  } = useAuthStore();

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [fullNameInput, setFullNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [dobInput, setDobInput] = useState('');
  const [genderInput, setGenderInput] = useState<Gender | null>(null);
  const [bloodGroupInput, setBloodGroupInput] = useState<BloodGroup | null>(null);
  const [cityInput, setCityInput] = useState('');
  const [provinceInput, setProvinceInput] = useState('');
  const [emergencyNameInput, setEmergencyNameInput] = useState('');
  const [emergencyRelationInput, setEmergencyRelationInput] = useState('');
  const [emergencyPhoneInput, setEmergencyPhoneInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const openEditModal = () => {
    clearError();
    setFormError(null);
    setFullNameInput(profile?.fullName || firebaseUser?.displayName || '');
    setPhoneInput(profile?.phoneNumber || '');
    setDobInput(profile?.dateOfBirth || '');
    setGenderInput(profile?.gender ?? null);
    setBloodGroupInput(profile?.bloodGroup ?? null);
    setCityInput(profile?.city || '');
    setProvinceInput(profile?.province || '');
    setEmergencyNameInput(profile?.emergencyContact?.name || '');
    setEmergencyRelationInput(profile?.emergencyContact?.relationship || '');
    setEmergencyPhoneInput(profile?.emergencyContact?.phoneNumber || '');
    setEditModalVisible(true);
  };

  const handleSaveProfile = async () => {
    if (isLoading) return;
    setFormError(null);

    const nameErr = authValidation.validateFullName(fullNameInput);
    if (nameErr) {
      setFormError(nameErr);
      return;
    }

    if (phoneInput.trim()) {
      const phoneErr = authValidation.validatePhoneNumber(phoneInput);
      if (phoneErr) {
        setFormError(phoneErr);
        return;
      }
    }

    if (dobInput.trim() && !/^\d{2}\/\d{2}\/\d{4}$/.test(dobInput.trim())) {
      setFormError('Date of birth must use DD/MM/YYYY format (e.g. 14/05/1990).');
      return;
    }

    const hasEmergency =
      emergencyNameInput.trim() ||
      emergencyRelationInput.trim() ||
      emergencyPhoneInput.trim();

    const success = await updatePatientProfile({
      fullName: fullNameInput.trim(),
      phoneNumber: phoneInput.trim(),
      dateOfBirth: dobInput.trim() || null,
      gender: genderInput,
      bloodGroup: bloodGroupInput,
      city: cityInput.trim(),
      province: provinceInput.trim(),
      emergencyContact: hasEmergency
        ? {
            name: emergencyNameInput.trim(),
            relationship: emergencyRelationInput.trim() || 'Family',
            phoneNumber: emergencyPhoneInput.trim(),
          }
        : null,
    });

    if (success) {
      setEditModalVisible(false);
      Alert.alert('Profile Updated', 'Your patient profile has been saved to Cloud Firestore.');
    }
  };

  const handleResendVerification = async () => {
    const sent = await resendVerificationEmail();
    if (sent) {
      Alert.alert(
        'Verification Email Sent',
        `A verification link has been sent to ${firebaseUser?.email}.`
      );
    }
  };

  const handleRefreshVerification = async () => {
    const verified = await refreshVerificationStatus();
    if (verified) {
      Alert.alert('Email Verified', 'Your email address is now verified.');
    } else {
      Alert.alert(
        'Not Verified Yet',
        'Please click the verification link in your inbox, then tap Refresh Status again.'
      );
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of MediCare+?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  const displayName =
    profile?.fullName || firebaseUser?.displayName || 'MediCare+ Patient';
  const displayEmail = profile?.email || firebaseUser?.email || '';
  const avatarUrl = profile?.profileImage || firebaseUser?.photoURL || null;
  const emailVerified = firebaseUser?.emailVerified ?? false;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Header Card */}
        <Card variant="elevated" style={styles.profileHeaderCard}>
          <View style={styles.avatarContainer}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatarImage} contentFit="cover" />
            ) : (
              <View style={styles.avatar}>
                <Ionicons name="person" size={40} color={Colors.primary} />
              </View>
            )}
          </View>

          <Text style={styles.userName}>{displayName}</Text>
          <Text style={styles.userEmail}>{displayEmail}</Text>

          <View style={styles.quickTagsRow}>
            <Badge
              label={emailVerified ? 'Verified Email' : 'Email Unverified'}
              variant={emailVerified ? 'success' : 'warning'}
            />
            {profile?.bloodGroup && (
              <Badge label={`Blood: ${profile.bloodGroup}`} variant="info" />
            )}
            {profile?.city ? (
              <Badge label={`${profile.city}, LK`} variant="neutral" />
            ) : null}
          </View>

          <Button
            title="Edit Patient Profile"
            onPress={openEditModal}
            variant="secondary"
            size="sm"
            icon={<Ionicons name="create-outline" size={16} color={Colors.primaryDark} />}
            style={styles.editProfileButton}
          />
        </Card>

        {/* Global Auth / Firestore Error Alert */}
        {error && (
          <Card variant="outlined" style={styles.errorCard}>
            <View style={styles.errorRow}>
              <Ionicons name="alert-circle" size={20} color={Colors.status.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
            <Button
              title="Retry Sync"
              onPress={refreshProfile}
              variant="outline"
              size="sm"
              style={{ marginTop: Spacing.sm }}
            />
          </Card>
        )}

        {/* Email Verification Reminder Banner */}
        {!emailVerified && (
          <Card variant="tinted" style={styles.verifyCard}>
            <View style={styles.verifyHeader}>
              <Ionicons name="mail-unread-outline" size={22} color={Colors.status.warning} />
              <View style={styles.verifyInfo}>
                <Text style={styles.verifyTitle}>Verify Your Email Address</Text>
                <Text style={styles.verifySub}>
                  Confirm your email to strengthen your MediCare+ patient account security.
                </Text>
              </View>
            </View>
            <View style={styles.verifyActions}>
              <Button
                title="Resend Email"
                onPress={handleResendVerification}
                variant="outline"
                size="sm"
                loading={isLoading}
                style={{ flex: 1 }}
              />
              <Button
                title="Refresh Status"
                onPress={handleRefreshVerification}
                variant="primary"
                size="sm"
                loading={isLoading}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        )}

        {/* Personal & Account Information Section */}
        <Text style={styles.sectionTitle}>Patient Profile Details</Text>

        {!profile && isLoading ? (
          <Card variant="outlined" style={styles.loadingCard}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={styles.loadingProfileText}>Loading profile from Cloud Firestore...</Text>
          </Card>
        ) : (
          <Card variant="outlined" style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Ionicons name="call-outline" size={20} color={Colors.primary} />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Phone Number</Text>
                <Text style={styles.infoValue}>
                  {profile?.phoneNumber || 'Not set'}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.infoRow}>
              <Ionicons name="calendar-outline" size={20} color={Colors.primaryDark} />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Date of Birth</Text>
                <Text style={styles.infoValue}>
                  {profile?.dateOfBirth || 'Not set'}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.infoRow}>
              <Ionicons name="person-outline" size={20} color={Colors.secondary} />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Gender</Text>
                <Text style={styles.infoValue}>
                  {formatGenderLabel(profile?.gender)}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.infoRow}>
              <Ionicons name="location-outline" size={20} color={Colors.primaryDark} />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Location (Sri Lanka)</Text>
                <Text style={styles.infoValue}>
                  {profile?.city || profile?.province
                    ? [profile.city, profile.province].filter(Boolean).join(', ')
                    : 'Not set'}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.infoRow}>
              <Ionicons name="medkit-outline" size={20} color={Colors.status.warning} />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Emergency Contact</Text>
                <Text style={styles.infoValue}>
                  {profile?.emergencyContact?.name
                    ? `${profile.emergencyContact.name} (${profile.emergencyContact.relationship}) • ${profile.emergencyContact.phoneNumber}`
                    : 'Not set'}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.infoRow}>
              <Ionicons name="finger-print-outline" size={20} color={Colors.text.muted} />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Patient UID & Record Timestamps</Text>
                <Text style={styles.uidValue} numberOfLines={1}>
                  UID: {profile?.uid || firebaseUser?.uid}
                </Text>
                <Text style={styles.timestampText}>
                  Created: {formatTimestamp(profile?.createdAt)} • Updated:{' '}
                  {formatTimestamp(profile?.updatedAt)}
                </Text>
              </View>
            </View>
          </Card>
        )}

        {/* Sri Lankan National Emergency Services Card */}
        <Text style={styles.sectionTitle}>National Health Helplines (Sri Lanka)</Text>

        <Card variant="tinted" style={styles.emergencyCard}>
          <View style={styles.emergencyRow}>
            <Ionicons name="shield-checkmark" size={24} color={Colors.primaryDark} />
            <View style={styles.emergencyInfo}>
              <Text style={styles.emergencyTitle}>1990 Suwa Seriya Ambulance</Text>
              <Text style={styles.emergencySub}>
                Islandwide Free Pre-Hospital Emergency Care
              </Text>
            </View>
            <Badge label="Dial 1990" variant="success" />
          </View>
        </Card>

        {/* Sign Out Button */}
        <Button
          title="Sign Out"
          onPress={handleSignOut}
          variant="outline"
          size="lg"
          loading={isLoading}
          disabled={isLoading}
          icon={<Ionicons name="log-out-outline" size={20} color={Colors.status.error} />}
          textStyle={{ color: Colors.status.error }}
          style={styles.signOutButton}
        />
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={editModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <KeyboardAvoidingView
            style={styles.flex}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <View style={styles.modalHeader}>
              <TouchableOpacity
                onPress={() => setEditModalVisible(false)}
                disabled={isLoading}
              >
                <Text style={styles.modalCancel}>Cancel</Text>
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <View style={{ width: 52 }} />
            </View>

            <ScrollView
              contentContainerStyle={styles.modalBody}
              keyboardShouldPersistTaps="handled"
            >
              {(formError || error) && (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle" size={18} color={Colors.status.error} />
                  <Text style={styles.errorBannerText}>{formError || error}</Text>
                </View>
              )}

              <Input
                label="Full Name"
                placeholder="e.g. Kasun Perera"
                value={fullNameInput}
                onChangeText={setFullNameInput}
              />

              <Input
                label="Phone Number"
                placeholder="+94 77 123 4567"
                value={phoneInput}
                onChangeText={setPhoneInput}
                keyboardType="phone-pad"
              />

              <Input
                label="Date of Birth (DD/MM/YYYY)"
                placeholder="14/05/1990"
                value={dobInput}
                onChangeText={setDobInput}
              />

              <Text style={styles.chipLabel}>Gender</Text>
              <View style={styles.chipRow}>
                {GENDER_OPTIONS.map((opt) => {
                  const selected = genderInput === opt.value;
                  return (
                    <TouchableOpacity
                      key={opt.value}
                      style={[styles.chip, selected && styles.chipSelected]}
                      onPress={() => setGenderInput(opt.value)}
                    >
                      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.chipLabel}>Blood Group</Text>
              <View style={styles.chipRow}>
                {BLOOD_GROUPS.map((bg) => {
                  const selected = bloodGroupInput === bg;
                  return (
                    <TouchableOpacity
                      key={bg}
                      style={[styles.chip, selected && styles.chipSelected]}
                      onPress={() => setBloodGroupInput(bg)}
                    >
                      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                        {bg}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Input
                label="City"
                placeholder="e.g. Colombo 03 / Kandy / Jaffna"
                value={cityInput}
                onChangeText={setCityInput}
              />

              <Input
                label="Province"
                placeholder="e.g. Western Province"
                value={provinceInput}
                onChangeText={setProvinceInput}
              />

              <Text style={styles.modalSubHeading}>Emergency Contact</Text>

              <Input
                label="Contact Name"
                placeholder="e.g. Nirmala Perera"
                value={emergencyNameInput}
                onChangeText={setEmergencyNameInput}
              />

              <Input
                label="Relationship"
                placeholder="e.g. Spouse / Parent"
                value={emergencyRelationInput}
                onChangeText={setEmergencyRelationInput}
              />

              <Input
                label="Contact Phone (+94)"
                placeholder="+94 71 890 1234"
                value={emergencyPhoneInput}
                onChangeText={setEmergencyPhoneInput}
                keyboardType="phone-pad"
              />

              <Button
                title="Save Changes"
                onPress={handleSaveProfile}
                variant="primary"
                size="lg"
                loading={isLoading}
                disabled={isLoading}
                style={styles.saveButton}
              />
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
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
    marginBottom: Spacing.md,
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryUltraLight,
    borderWidth: 2,
    borderColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 84,
    height: 84,
    borderRadius: BorderRadius.full,
    borderWidth: 2,
    borderColor: Colors.primaryLight,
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
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  editProfileButton: {
    marginTop: Spacing.md,
  },
  errorCard: {
    marginBottom: Spacing.md,
    borderColor: Colors.status.error,
    backgroundColor: Colors.status.errorBg,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  errorText: {
    flex: 1,
    fontSize: Typography.fontSizes.xs,
    color: Colors.status.errorText,
  },
  verifyCard: {
    marginBottom: Spacing.lg,
  },
  verifyHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  verifyInfo: {
    flex: 1,
  },
  verifyTitle: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  verifySub: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  verifyActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  sectionTitle: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
    marginBottom: Spacing.sm,
    marginTop: Spacing.sm,
  },
  loadingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    padding: Spacing.xl,
    marginBottom: Spacing.md,
  },
  loadingProfileText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.text.secondary,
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
  uidValue: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  timestampText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.muted,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border.light,
    marginVertical: Spacing.sm,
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
  signOutButton: {
    borderColor: Colors.status.error,
    marginBottom: Spacing.xl,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border.light,
  },
  modalCancel: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.text.secondary,
    fontWeight: Typography.fontWeights.medium,
  },
  modalTitle: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  modalBody: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  modalSubHeading: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  chipLabel: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.medium,
    color: Colors.text.secondary,
    marginBottom: Spacing.xs,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    marginBottom: Spacing.md,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.border.default,
    backgroundColor: Colors.surfaceSubtle,
  },
  chipSelected: {
    backgroundColor: Colors.primaryUltraLight,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    fontWeight: Typography.fontWeights.medium,
  },
  chipTextSelected: {
    color: Colors.primaryDark,
    fontWeight: Typography.fontWeights.bold,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.status.errorBg,
    borderWidth: 1,
    borderColor: Colors.status.error,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  errorBannerText: {
    flex: 1,
    fontSize: Typography.fontSizes.xs,
    color: Colors.status.errorText,
    fontWeight: Typography.fontWeights.medium,
  },
  saveButton: {
    marginTop: Spacing.md,
    marginBottom: Spacing.xl,
  },
});
