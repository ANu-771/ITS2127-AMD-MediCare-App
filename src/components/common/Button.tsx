/**
 * Common Button Component
 * Light green primary styling with healthcare theme
 */

import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { Colors } from '@/constants/theme/colors';
import { Typography } from '@/constants/theme/typography';
import { Spacing } from '@/constants/theme/spacing';
import { BorderRadius } from '@/constants/theme/borderRadius';
import { Shadows } from '@/constants/theme/shadows';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  style,
  textStyle,
  icon,
}) => {
  const getContainerStyle = (): ViewStyle => {
    let base: ViewStyle = { ...styles.base };

    // Size
    if (size === 'sm') base = { ...base, paddingVertical: Spacing.xs, paddingHorizontal: Spacing.md };
    if (size === 'lg') base = { ...base, paddingVertical: Spacing.lg, paddingHorizontal: Spacing.xxl };

    // Variant
    switch (variant) {
      case 'primary':
        base = { ...base, backgroundColor: Colors.primary, ...Shadows.sm };
        break;
      case 'secondary':
        base = { ...base, backgroundColor: Colors.primaryUltraLight };
        break;
      case 'outline':
        base = {
          ...base,
          backgroundColor: 'transparent',
          borderWidth: 1.5,
          borderColor: Colors.primary,
        };
        break;
      case 'danger':
        base = { ...base, backgroundColor: Colors.status.error };
        break;
      case 'ghost':
        base = { ...base, backgroundColor: 'transparent' };
        break;
    }

    if (disabled || loading) {
      base = { ...base, opacity: 0.6 };
    }

    return base;
  };

  const getTextStyle = (): TextStyle => {
    let base: TextStyle = { ...styles.text };

    if (size === 'sm') base = { ...base, fontSize: Typography.fontSizes.sm };
    if (size === 'lg') base = { ...base, fontSize: Typography.fontSizes.lg };

    switch (variant) {
      case 'primary':
      case 'danger':
        base = { ...base, color: Colors.text.inverse };
        break;
      case 'secondary':
      case 'outline':
        base = { ...base, color: Colors.primaryDark };
        break;
      case 'ghost':
        base = { ...base, color: Colors.text.secondary };
        break;
    }

    return base;
  };

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      disabled={disabled || loading}
      style={[getContainerStyle(), style]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' || variant === 'danger' ? Colors.text.inverse : Colors.primary}
        />
      ) : (
        <>
          {icon}
          <Text style={[getTextStyle(), textStyle]}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.md,
  },
  text: {
    fontSize: Typography.fontSizes.base,
    fontWeight: Typography.fontWeights.semiBold,
  },
});

export default Button;
