export const THEME_OPTIONS = [
  { value: "theme-light", label: "Light Terminal", scheme: "light" },
  { value: "theme-dark", label: "Dark Terminal", scheme: "dark" },
  { value: "theme-black-teal", label: "Teal Terminal", scheme: "dark" },
  { value: "theme-black-green", label: "Green Matrix", scheme: "dark" },
  { value: "theme-blue", label: "Blue Terminal", scheme: "dark" },
  { value: "theme-black-red", label: "Red Terminal", scheme: "dark" },
  { value: "theme-green", label: "Green Terminal", scheme: "light" },
] as const;

export const DEFAULT_THEME = "theme-black-teal";

export type ThemeValue = (typeof THEME_OPTIONS)[number]["value"];
export type ColorScheme = "light" | "dark";

export function getThemeScheme(theme: string): ColorScheme {
  const match = THEME_OPTIONS.find((option) => option.value === theme);
  return match?.scheme ?? "dark";
}
