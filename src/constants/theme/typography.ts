/**
 * MediCare+ Typography Tokens
 */

import { Platform } from 'react-native';

export const Typography = {
  fontFamily: Platform.select({
    ios: {
      regular: 'System',
      medium: 'System',
      semiBold: 'System',
      bold: 'System',
    },
    android: {
      regular: 'Roboto',
      medium: 'Roboto',
      semiBold: 'Roboto',
      bold: 'Roboto',
    },
    default: {
      regular: 'sans-serif',
      medium: 'sans-serif',
      semiBold: 'sans-serif',
      bold: 'sans-serif',
    },
  }),

  fontSizes: {
    xs: 12,
    sm: 14,
    md: 16,
    base: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 30,
    hero: 36,
  },

  fontWeights: {
    regular: '400' as const,
    medium: '500' as const,
    semiBold: '600' as const,
    bold: '700' as const,
    extraBold: '800' as const,
  },

  lineHeights: {
    tight: 1.2,
    normal: 1.4,
    relaxed: 1.6,
  },
} as const;
