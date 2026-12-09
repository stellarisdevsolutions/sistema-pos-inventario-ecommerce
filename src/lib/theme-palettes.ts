export const THEME_PALETTE_IDS = [
  "kano",
  "indigo",
  "blue",
  "green",
  "orange",
  "red",
  "fuchsia",
  "burgundy",
  "purple",
  "yellow",
  "cyan",
  "noir",
] as const;

export type ThemePaletteId = (typeof THEME_PALETTE_IDS)[number];

export const DEFAULT_THEME_PALETTE: ThemePaletteId = "kano";

export interface ThemePaletteOption {
  id: ThemePaletteId;
  name: string;
  description: string;
  group: "principales" | "tendencia";
  swatch: string;
  accent: string;
  sidebar: string;
}

export const THEME_PALETTES: readonly ThemePaletteOption[] = [
  {
    id: "kano",
    name: "Petróleo Lima",
    description: "Original Kano Dev · Petróleo profundo con acento lima eléctrico",
    group: "principales",
    swatch: "#0c4651",
    accent: "#e6ff2a",
    sidebar: "#08343d",
  },
  {
    id: "indigo",
    name: "Índigo",
    description: "Estilo Finnova moderno con barra nocturna índigo",
    group: "principales",
    swatch: "#5b50ec",
    accent: "#766cff",
    sidebar: "#1f1f3b",
  },
  {
    id: "blue",
    name: "Azul",
    description: "Azul corporativo limpio ideal para tecnología y servicios",
    group: "principales",
    swatch: "#2563eb",
    accent: "#4f8df9",
    sidebar: "#17233f",
  },
  {
    id: "green",
    name: "Verde",
    description: "Esmeralda luminoso para farmacias, mercado y consumo",
    group: "principales",
    swatch: "#059669",
    accent: "#10b981",
    sidebar: "#132924",
  },
  {
    id: "orange",
    name: "Naranja",
    description: "Estilo Xiaomi (#FF6900) sobre carbón neutro limpio y moderno",
    group: "principales",
    swatch: "#ff6900",
    accent: "#e85900",
    sidebar: "#15161a",
  },
  {
    id: "red",
    name: "Rojo",
    description: "Carbón grafito con rojo carmesí nítido para ofertas y alto impacto",
    group: "principales",
    swatch: "#f2263e",
    accent: "#dc2626",
    sidebar: "#15161a",
  },
  {
    id: "fuchsia",
    name: "Fucsia",
    description: "Grafito elegante con fucsia eléctrico para moda, belleza y regalos",
    group: "principales",
    swatch: "#f0267d",
    accent: "#db2777",
    sidebar: "#15151a",
  },
  {
    id: "burgundy",
    name: "Guindo",
    description: "Obsidiana con vino borgoña y acento rubí de contraste distinguido",
    group: "principales",
    swatch: "#881337",
    accent: "#e11d48",
    sidebar: "#151417",
  },
  {
    id: "purple",
    name: "Morado",
    description: "Violeta creativo para marcas digitales y boutiques",
    group: "principales",
    swatch: "#7c3aed",
    accent: "#9d64f7",
    sidebar: "#23193b",
  },
  {
    id: "yellow",
    name: "Amarillo Solar",
    description: "Estilo Mercado Libre / DeWalt · Amarillo vibrante sobre carbón puro",
    group: "tendencia",
    swatch: "#facc15",
    accent: "#eab308",
    sidebar: "#141518",
  },
  {
    id: "cyan",
    name: "Turquesa",
    description: "Cian fresco y luminoso para estética moderna",
    group: "tendencia",
    swatch: "#0891b2",
    accent: "#1db4d4",
    sidebar: "#132631",
  },
  {
    id: "noir",
    name: "Grafito Noir",
    description: "Monocromático editorial en negro mate y alto contraste",
    group: "tendencia",
    swatch: "#18181b",
    accent: "#3f3f46",
    sidebar: "#141418",
  },
];

const VALID_THEME_PALETTE_SET = new Set<string>(THEME_PALETTE_IDS);

export function normalizeThemePalette(value?: string | null): ThemePaletteId {
  const normalized = value?.trim().toLowerCase();
  if (normalized && VALID_THEME_PALETTE_SET.has(normalized)) {
    return normalized as ThemePaletteId;
  }
  return DEFAULT_THEME_PALETTE;
}
