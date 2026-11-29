/**
 * Centralized MediCare+ Theme Export
 */

export * from './colors';
export * from './typography';
export * from './spacing';
export * from './borderRadius';
export * from './shadows';

import { Colors } from './colors';
import { Typography } from './typography';
import { Spacing, LayoutConstants } from './spacing';
import { BorderRadius } from './borderRadius';
import { Shadows } from './shadows';

export const Theme = {
  colors: Colors,
  typography: Typography,
  spacing: Spacing,
  layout: LayoutConstants,
  borderRadius: BorderRadius,
  shadows: Shadows,
} as const;

export default Theme;
