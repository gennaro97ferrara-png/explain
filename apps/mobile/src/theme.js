// Design system centrale di Explain.
// Un'unica fonte di verita per colori, spaziature, tipografia, raggi e ombre.
// Le schermate non devono piu usare valori hex sparsi: importano da qui.

export const colors = {
  // Sfondi
  bg: "#0A0C10",
  bgElevated: "#0E1116",
  surface: "#141A22",
  surfaceMuted: "#11161E",
  surfaceStrong: "#1B222C",

  // Bordi / divisori
  border: "#232C38",
  borderSoft: "#1A212B",
  hairline: "#1E2530",

  // Testo
  text: "#F5F8FC",
  textSecondary: "#AEB8C6",
  textMuted: "#6C7686",
  textInverse: "#0B0E13",

  // Brand
  accent: "#F6C445",
  accentBright: "#FFD66B",
  accentDeep: "#E9A52E",
  accentSoft: "rgba(246,196,69,0.14)",
  onAccent: "#11140C",

  // Semantici
  success: "#4ADE80",
  danger: "#FB6F6F",
  info: "#5AA7FF",

  // Overlay / scrim
  scrim: "rgba(0,0,0,0.55)",
  glass: "rgba(20,26,34,0.72)",
};

// Gradienti pronti per <LinearGradient/>
export const gradients = {
  accent: ["#FFD66B", "#F6C445", "#E9A52E"],
  brandGlow: ["#1B222C", "#0E1116"],
  feedScrim: ["transparent", "rgba(8,10,13,0.35)", "rgba(8,10,13,0.95)"],
  feedTopScrim: ["rgba(8,10,13,0.65)", "transparent"],
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
};

export const typography = {
  display: { fontSize: 40, fontWeight: "900", letterSpacing: -0.5 },
  h1: { fontSize: 26, fontWeight: "800", letterSpacing: -0.3 },
  h2: { fontSize: 21, fontWeight: "800", letterSpacing: -0.2 },
  title: { fontSize: 17, fontWeight: "700" },
  body: { fontSize: 15, fontWeight: "500" },
  label: { fontSize: 13, fontWeight: "700", letterSpacing: 0.2 },
  caption: { fontSize: 12, fontWeight: "600" },
  overline: { fontSize: 11, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase" },
};

// Ombre cross-platform: shadow* su iOS, elevation su Android.
export const shadow = {
  card: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 6,
  },
  accent: {
    shadowColor: "#F6C445",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  floating: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 12,
  },
};

export const theme = { colors, gradients, spacing, radius, typography, shadow };
export default theme;
