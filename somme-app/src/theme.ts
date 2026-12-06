const darkColors = {
  background: "#090B09",
  surface: "#121512",
  surfaceRaised: "#191D19",
  border: "#2A3029",
  text: "#F2F4EF",
  muted: "#969D92",
  accent: "#C9F36A",
  accentPressed: "#B5DE5D",
  accentText: "#161C0F",
  accentSurface: "#1E2813",
  accentBorder: "#3A4B23",
  danger: "#FF8A80",
  info: "#64B5F6",
  purple: "#C4B5FD",
  warning: "#FFB74D",
}

export type ThemeColors = Record<keyof typeof darkColors, string>
export type ThemeMode = "dark" | "light"

export const themeColors: Record<ThemeMode, ThemeColors> = {
  dark: darkColors,
  light: {
    background: "#F3F4EE",
    surface: "#FFFFFF",
    surfaceRaised: "#E8ECE3",
    border: "#C9D1C2",
    text: "#1C2418",
    muted: "#58634F",
    accent: "#527A2A",
    accentPressed: "#426823",
    accentText: "#FFFFFF",
    accentSurface: "#EAF1DD",
    accentBorder: "#C6D7AA",
    danger: "#B42318",
    info: "#2563EB",
    purple: "#7C3AED",
    warning: "#C2410C",
  },
}