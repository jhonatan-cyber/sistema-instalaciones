const darkColors = {
  background: "#0B0B0C",
  surface: "#151517",
  surfaceRaised: "#222225",
  border: "#37373B",
  text: "#FFFFFF",
  muted: "#A1A1AA",
  accent: "#C6FF24",
  accentInk: "#C6FF24",
  accentPressed: "#B5DE5D",
  accentText: "#0B0B0C",
  accentSurface: "#222225",
  accentBorder: "#C6FF24",
  danger: "#FF8A80",
  info: "#C6FF24",
  purple: "#C4B5FD",
  warning: "#FFB74D",
}

export type ThemeColors = Record<keyof typeof darkColors, string>
export type ThemeMode = "dark" | "light"

export const themeColors: Record<ThemeMode, ThemeColors> = {
  dark: darkColors,
  light: {
    background: "#FFFFFF",
    surface: "#FFFFFF",
    surfaceRaised: "#F4F4F5",
    border: "#D4D4D8",
    text: "#0B0B0C",
    muted: "#52525B",
    accent: "#C6FF24",
    accentInk: "#4F6B00",
    accentPressed: "#B5DE5D",
    accentText: "#0B0B0C",
    accentSurface: "#F0FFC2",
    accentBorder: "#A3D000",
    danger: "#B42318",
    info: "#4F6B00",
    purple: "#7C3AED",
    warning: "#C2410C",
  },
}