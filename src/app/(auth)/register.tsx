/**
 * Patient Registration Screen
 * Creates a Firebase Auth account, sends email verification, and writes the
 * patient profile document at Firestore users/{uid}. Never saves passwords in Firestore.
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme/colors';
import { Typography } from '@/constants/theme/typography';
import { Spacing } from '@/constants/theme/spacing';
import { BorderRadius } from '@/constants/theme/borderRadius';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';
import { useAuthStore } from '@/stores/authStore';
import { authValidation } from '@/services/authService';

interface RegisterErrors {
  fullName?: string;
  email?: string;
  phoneNumber?: string;
  password?: string;
  confirmPassword?: string;
}

export default function RegisterScreen() {
  const router = useRouter();
  const { register, isLoading, error, clearError } = useAuthStore();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<RegisterErrors>({});
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    clearError();
  }, [clearError]);

  const clearFieldError = (field: keyof RegisterErrors) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (error) clearError();
  };

  const validateForm = (): boolean => {
    const errors: RegisterErrors = {
      fullName: authValidation.validateFullName(fullName) ?? undefined,
      email: authValidation.validateEmail(email) ?? undefined,
      phoneNumber: authValidation.validatePhoneNumber(phoneNumber) ?? undefined,
      password: authValidation.validatePassword(password) ?? undefined,
      confirmPassword:
        authValidation.validateConfirmPassword(password, confirmPassword) ?? undefined,
    };

    setFieldErrors(errors);
    return !Object.values(errors).some(Boolean);
  };

  const handleRegister = async () => {
    if (isLoading) return;
    clearError();
    setNotice(null);

    if (!validateForm()) return;

    const success = await register({
      fullName,
      email,
      phoneNumber,
      password,
    });

    if (success) {
      router.replace('/(tabs)');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View>
            {/* Header */}
            <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={24} color={Colors.text.primary} />
            </TouchableOpacity>

            <View style={styles.header}>
              <View style={styles.badge}>
                <Ionicons name="person-add-outline" size={16} color={Colors.primary} />
                <Text style={styles.badgeText}>New Patient • Sri Lanka</Text>
              </View>
              <Text style={styles.title}>Create Account</Text>
              <Text style={styles.subtitle}>
                Sign up to securely store your prescriptions, vitals, and schedules.
              </Text>
            </View>

            {/* Error or Notice Banner */}
            {error && (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={18} color={Colors.status.error} />
                <Text style={styles.errorBannerText}>{error}</Text>
              </View>
            )}

            {notice && !error && (
              <View style={styles.infoBanner}>
                <Ionicons name="information-circle" size={18} color={Colors.secondary} />
                <Text style={styles.infoBannerText}>{notice}</Text>
              </View>
            )}

            {/* Input Fields */}
            <View style={styles.form}>
              <Input
                label="Full Name"
                placeholder="e.g. Kasun Perera / Dinithi Silva"
                value={fullName}
                onChangeText={(text) => {
                  setFullName(text);
                  clearFieldError('fullName');
                }}
                error={fieldErrors.fullName}
                editable={!isLoading}
                leftIcon={<Ionicons name="person-outline" size={20} color={Colors.text.muted} />}
              />

              <Input
                label="Email Address"
                placeholder="kasun.perera@example.lk"
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  clearFieldError('email');
                }}
                error={fieldErrors.email}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isLoading}
                leftIcon={<Ionicons name="mail-outline" size={20} color={Colors.text.muted} />}
              />

              <Input
                label="Phone Number (+94)"
                placeholder="+94 77 123 4567"
                value={phoneNumber}
                onChangeText={(text) => {
                  setPhoneNumber(text);
                  clearFieldError('phoneNumber');
                }}
                error={fieldErrors.phoneNumber}
                keyboardType="phone-pad"
                editable={!isLoading}
                leftIcon={<Ionicons name="call-outline" size={20} color={Colors.text.muted} />}
              />

              <Input
                label="Password"
                placeholder="Minimum 8 chars (letters & numbers)"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  clearFieldError('password');
                }}
                error={fieldErrors.password}
                secureTextEntry={!showPassword}
                editable={!isLoading}
                leftIcon={<Ionicons name="lock-closed-outline" size={20} color={Colors.text.muted} />}
                rightIcon={
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    disabled={isLoading}
                  >
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={20}
                      color={Colors.text.muted}
                    />
                  </TouchableOpacity>
                }
              />

              <Input
                label="Confirm Password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  clearFieldError('confirmPassword');
                }}
                error={fieldErrors.confirmPassword}
                secureTextEntry={!showConfirmPassword}
                editable={!isLoading}
                leftIcon={<Ionicons name="shield-checkmark-outline" size={20} color={Colors.text.muted} />}
                rightIcon={
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    disabled={isLoading}
                  >
                    <Ionicons
                      name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={20}
                      color={Colors.text.muted}
                    />
                  </TouchableOpacity>
                }
              />

              <Button
                title="Create Account"
                onPress={handleRegister}
                variant="primary"
                size="lg"
                loading={isLoading}
                disabled={isLoading}
                style={styles.signUpButton}
              />

              {/* Divider */}
              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>OR</Text>
                <View style={styles.dividerLine} />
              </View>

              {/* Continue with Google */}
              <GoogleSignInButton
                disabled={isLoading}
                onSuccess={() => router.replace('/(tabs)')}
                onNotice={(msg) => setNotice(msg)}
              />
            </View>
          </View>

          {/* Footer Link */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity
              onPress={() => router.replace('/(auth)/login')}
              disabled={isLoading}
            >
              <Text style={styles.loginLink}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  backButton: {
    alignSelf: 'flex-start',
    padding: Spacing.xs,
  },
  header: {
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.primaryUltraLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xxs,
    borderRadius: BorderRadius.full,
    alignSelf: 'flex-start',
    marginBottom: Spacing.sm,
  },
  badgeText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.primaryDark,
  },
  title: {
    fontSize: Typography.fontSizes.xxl,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  subtitle: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.text.secondary,
    marginTop: Spacing.xs,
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
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.status.infoBg,
    borderWidth: 1,
    borderColor: Colors.secondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  infoBannerText: {
    flex: 1,
    fontSize: Typography.fontSizes.xs,
    color: Colors.status.infoText,
    fontWeight: Typography.fontWeights.medium,
  },
  form: {
    marginVertical: Spacing.sm,
  },
  signUpButton: {
    marginTop: Spacing.sm,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Spacing.lg,
    gap: Spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border.default,
  },
  dividerText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.muted,
    fontWeight: Typography.fontWeights.semiBold,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  footerText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.text.secondary,
  },
  loginLink: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.primary,
    fontWeight: Typography.fontWeights.bold,
  },
});
