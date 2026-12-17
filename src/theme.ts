import { BRAND_TEAL, BRAND_TEAL_LIGHT, type Theme } from "./constants";

interface ThemeTokens {
  bg: string;
  fg: string;
  border: string;
  hover: string;
  pressed: string;
  icon: string;
  disabledBg: string;
  disabledFg: string;
  disabledBorder: string;
}

export const THEME_TOKENS: Record<Theme, ThemeTokens> = {
  black: {
    bg: "#111418",
    fg: "#FFFFFF",
    border: "#111418",
    hover: "#262B33",
    pressed: "#000000",
    icon: BRAND_TEAL_LIGHT,
    disabledBg: "#A3A7AD",
    disabledFg: "#E7E9EC",
    disabledBorder: "#A3A7AD",
  },
  white: {
    bg: "#FFFFFF",
    fg: "#111418",
    border: "#E6E8EB",
    hover: "#F3F4F6",
    pressed: "#E6E8EB",
    icon: BRAND_TEAL,
    disabledBg: "#FFFFFF",
    disabledFg: "#B4B8BE",
    disabledBorder: "#F0F1F3",
  },
  outline: {
    bg: "#FFFFFF",
    fg: "#111418",
    border: "#111418",
    hover: "#F3F4F6",
    pressed: "#E6E8EB",
    icon: BRAND_TEAL,
    disabledBg: "#FFFFFF",
    disabledFg: "#B4B8BE",
    disabledBorder: "#C9CCD1",
  },
};
