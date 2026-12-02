export interface ThemeColors {
  blackDeep: string;
  blackSecondary: string;
  blackElevated: string;
  blackLight: string;
  primary: string;
  primaryVivid: string;
  primaryLight: string;
  primaryGlow: string;
  text: string;
  textMuted: string;
  accentWarm: string;
  accentOrange: string;
}

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  isLight?: boolean;
  colors: ThemeColors;
}

export interface BrandingConfig {
  name: string;
  tagline: string;
  heroTitleLine1: string;
  heroTitleLine2: string;
  heroSubtitle: string;
  badgeText: string;
  logoUrl: string | null;
  invoiceLogoUrl: string | null;
  address: string;
  phone: string;
  email: string;
  hours: string;
  currency: string;
  vatRate: number;
  thankYouMessage: string;
  theme: {
    id: string;
    colors: ThemeColors;
  };
  updatedAt?: string;
}

export interface ContrastCheckResult {
  ratio: number;
  levelAA: boolean;
  levelLargeAA: boolean;
  levelAAA: boolean;
  foreground: string;
  background: string;
}
