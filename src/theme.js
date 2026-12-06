import { extendTheme } from "@chakra-ui/react";

export const brand = { primary: "#4f46e5", dark: "#1e1b4b", accent: "#f59e0b" };

const theme = extendTheme({
  config: { initialColorMode: "light", useSystemColorMode: false },
  fonts: {
    heading: "Inter, system-ui, sans-serif",
    body: "Inter, system-ui, sans-serif",
  },
  colors: {
    brand: {
      50: "#eef2ff",
      100: "#e0e7ff",
      200: "#c7d2fe",
      300: "#a5b4fc",
      400: "#818cf8",
      500: brand.primary,
      600: "#4338ca",
      700: "#3730a3",
    },
    navy: { 500: brand.dark, 600: "#17153b", 700: "#0f0e2a" },
    accent: { 400: "#fbbf24", 500: brand.accent, 600: "#d97706" },
  },
  semanticTokens: {
    colors: {
      pageBg: { default: "#f3f4f6", _dark: "gray.900" },
      cardBg: { default: "white", _dark: "gray.800" },
      muted: { default: "gray.600", _dark: "gray.400" },
    },
  },
  styles: {
    global: { body: { bg: "pageBg" } },
  },
  components: {
    Button: {
      baseStyle: { fontWeight: 600, borderRadius: "lg" },
      variants: {
        brand: {
          bg: "brand.500",
          color: "white",
          _hover: { bg: "brand.600", _disabled: { bg: "brand.500" } },
        },
        navy: {
          bg: "navy.500",
          color: "white",
          _hover: { bg: "navy.600", _disabled: { bg: "navy.500" } },
        },
      },
    },
  },
});

export default theme;
