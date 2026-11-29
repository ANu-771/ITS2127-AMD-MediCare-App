/**
 * Common Card Component
 * Surface elevation with healthcare borders and rounded corners
 */

import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { Colors } from '@/constants/theme/colors';
import { Spacing } from '@/constants/theme/spacing';
import { BorderRadius } from '@/constants/theme/borderRadius';
import { Shadows } from '@/constants/theme/shadows';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  variant?: 'elevated' | 'outlined' | 'flat' | 'tinted';
}

export const Card: React.FC<CardProps> = ({
  children,
  style,
  variant = 'elevated',
}) => {
  const getCardStyle = (): ViewStyle => {
    switch (variant) {
      case 'outlined':
        return {
          backgroundColor: Colors.card,
          borderWidth: 1,
          borderColor: Colors.border.default,
        };
      case 'flat':
        return {
          backgroundColor: Colors.cardMuted,
        };
      case 'tinted':
        return {
          backgroundColor: Colors.primaryUltraLight,
          borderWidth: 1,
          borderColor: Colors.primaryMuted,
        };
      case 'elevated':
      default:
        return {
          backgroundColor: Colors.card,
          borderWidth: 1,
          borderColor: Colors.border.light,
          ...Shadows.sm,
        };
    }
  };

  return <View style={[styles.card, getCardStyle(), style]}>{children}</View>;
};

const styles = StyleSheet.create({
  card: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
  },
});

export default Card;
