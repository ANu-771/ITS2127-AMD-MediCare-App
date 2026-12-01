/**
 * Legacy theme re-export pointing to centralized Theme
 */

import { Colors as ThemeColors } from './theme/colors';
import { Spacing as ThemeSpacing, LayoutConstants } from './theme/spacing';

export const Colors = {
  light: {
    text: ThemeColors.text.primary,
    background: ThemeColors.background,
    backgroundElement: ThemeColors.primaryUltraLight,
    backgroundSelected: ThemeColors.primaryMuted,
    textSecondary: ThemeColors.text.secondary,
    tint: ThemeColors.primary,
  },
  dark: {
    text: '#ffffff',
    background: '#0F172A',
    backgroundElement: '#1E293B',
    backgroundSelected: '#334155',
    textSecondary: '#94A3B8',
    tint: ThemeColors.primaryLight,
  },
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = LayoutConstants.bottomTabHeight;
export const MaxContentWidth = LayoutConstants.maxContentWidth;

export * from './theme/index';
