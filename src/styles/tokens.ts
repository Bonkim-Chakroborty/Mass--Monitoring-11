/**
 * Centralized MESS MANAGER design tokens.
 * Mirrors Tailwind @theme variables in src/index.css for JS/Recharts consumption.
 */
export const DESIGN_TOKENS = {
  colors: {
    obsidian: '#111214',
    charcoal: '#1A1C20',
    canvas: '#F4F5F7',
    surface: '#FFFFFF',
    ink: '#141518',
    inkMuted: '#636873',
    inkSubtle: '#7C828D',
    limeAccent: '#C6F432',
    limeBar: '#B7E627',
    limeSoft: '#EFFAD4',
    limeInk: '#34540E',
    lavenderAccent: '#9D8DF1',
    lavenderSoft: '#EFEAFE',
    lavenderInk: '#3F2E8D',
    mintSoft: '#E6F6EC',
    mintInk: '#14532D',
    skySoft: '#EBF3FE',
    skyInk: '#1E3A8A',
    amberSoft: '#FEF3E2',
    amberInk: '#854D0E',
    blushSoft: '#FCECEC',
    blushInk: '#8F1D32',
  },
  radius: {
    card: 22,
    statCard: 20,
    control: 12,
    button: 12,
  },
  layout: {
    sidebarWidthPx: 252,
    topBarHeightPx: 72,
    maxContentWidthPx: 1440,
  },
} as const;
