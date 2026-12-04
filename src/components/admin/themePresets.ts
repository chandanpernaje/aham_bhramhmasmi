import type { DashboardConfig, DashboardHeaderStyle } from '../../lib/api';

export interface AdminThemePreset {
  id: string;
  nameEn: string;
  nameKn: string;
  accentColor: string;
  surfaceTint: string;
  headerStyle: DashboardHeaderStyle;
  avatarUrl: string;
}

export const ADMIN_THEME_PRESETS: AdminThemePreset[] = [
  {
    id: 'saffron',
    nameEn: 'Saffron Gold',
    nameKn: 'ಕೇಸರಿ ಚಿನ್ನ',
    accentColor: '#c6923b',
    surfaceTint: '#faf7f2',
    headerStyle: 'classic',
    avatarUrl: '/images/shankaracharya.jpg',
  },
  {
    id: 'indigo',
    nameEn: 'Deep Indigo',
    nameKn: 'ನೀಲ ವೇದಾಂತ',
    accentColor: '#3730a3',
    surfaceTint: '#f4f6fc',
    headerStyle: 'gradient',
    avatarUrl: '/images/devi.jpg',
  },
  {
    id: 'emerald',
    nameEn: 'Forest Emerald',
    nameKn: 'ಹಸಿರು ಪಚ್ಚೆ',
    accentColor: '#047857',
    surfaceTint: '#f2f9f6',
    headerStyle: 'bordered',
    avatarUrl: '/images/krishna.jpg',
  },
  {
    id: 'crimson',
    nameEn: 'Lotus Crimson',
    nameKn: 'ಕಮಲ ಕೆಂಪು',
    accentColor: '#9f1239',
    surfaceTint: '#fdf3f6',
    headerStyle: 'gradient',
    avatarUrl: '/images/shiva.jpg',
  },
  {
    id: 'teal',
    nameEn: 'Peacock Teal',
    nameKn: 'ಮಯೂರ ನೀಲಿ',
    accentColor: '#0f766e',
    surfaceTint: '#f2f8f8',
    headerStyle: 'minimal',
    avatarUrl: '/images/ganesha.jpg',
  },
];

export const AVATAR_OPTIONS = [
  { labelKn: 'ಶಂಕರಾಚಾರ್ಯರು', labelEn: 'Adi Shankaracharya', path: '/images/shankaracharya.jpg' },
  { labelKn: 'ದೇವೀ ಲಲಿತಾ', labelEn: 'Devi Lalita', path: '/images/devi.jpg' },
  { labelKn: 'ಶ್ರೀಕೃಷ್ಣ', labelEn: 'Sri Krishna', path: '/images/krishna.jpg' },
  { labelKn: 'ಶಿವ', labelEn: 'Shiva', path: '/images/shiva.jpg' },
  { labelKn: 'ಗಣೇಶ', labelEn: 'Ganesha', path: '/images/ganesha.jpg' },
];

export function resolveTheme(cfg?: Partial<DashboardConfig>): DashboardConfig {
  return {
    accentColor: cfg?.accentColor || '#c6923b',
    surfaceTint: cfg?.surfaceTint || '#faf7f2',
    headerStyle: cfg?.headerStyle || 'classic',
    welcomeTitle: cfg?.welcomeTitle || '',
    welcomeSubtitle: cfg?.welcomeSubtitle || '',
    avatarUrl: cfg?.avatarUrl || '/images/shankaracharya.jpg',
    badgeText: cfg?.badgeText || '',
  };
}
