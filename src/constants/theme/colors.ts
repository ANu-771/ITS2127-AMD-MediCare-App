/**
 * MediCare+ Theme Colors
 * Fresh light green and white healthcare palette.
 * Primary: Emerald / Mint Green (#10B981)
 * Backgrounds: Pure White (#FFFFFF) & Mint Tint (#ECFDF5)
 */

export const Colors = {
  // Brand colors
  primary: '#10B981',
  primaryDark: '#059669',
  primaryLight: '#34D399',
  primaryUltraLight: '#ECFDF5',
  primaryMuted: '#A7F3D0',

  // Secondary accents (clinical cyan/blue)
  secondary: '#0284C7',
  secondaryLight: '#E0F2FE',

  // Backgrounds & Surfaces
  background: '#FFFFFF',
  backgroundSecondary: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceSubtle: '#F1F5F9',
  card: '#FFFFFF',
  cardMuted: '#F9FAFB',

  // Text
  text: {
    primary: '#0F172A',
    secondary: '#475569',
    muted: '#94A3B8',
    light: '#CBD5E1',
    inverse: '#FFFFFF',
    primaryColored: '#059669',
  },

  // Borders & Dividers
  border: {
    light: '#F1F5F9',
    default: '#E2E8F0',
    focused: '#10B981',
    dark: '#CBD5E1',
  },

  // Clinical Status & Badges
  status: {
    success: '#10B981',
    successBg: '#D1FAE5',
    successText: '#065F46',

    warning: '#F59E0B',
    warningBg: '#FEF3C7',
    warningText: '#92400E',

    error: '#EF4444',
    errorBg: '#FEE2E2',
    errorText: '#991B1B',

    info: '#3B82F6',
    infoBg: '#DBEAFE',
    infoText: '#1E40AF',

    neutral: '#64748B',
    neutralBg: '#F1F5F9',
    neutralText: '#334155',
  },

  // Overlay
  overlay: 'rgba(15, 23, 42, 0.4)',
} as const;

export type ColorType = typeof Colors;
