import type { PaletteId } from '../types/article';

export interface PaletteDefinition {
  id: PaletteId;
  name: { en: string; vi: string };
  description: {
    light: { en: string; vi: string };
    dark: { en: string; vi: string };
  };
  swatches: {
    light: [string, string, string];
    dark: [string, string, string];
  };
}

export const PALETTES: PaletteDefinition[] = [
  {
    id: 'cartographer',
    name: {
      en: 'Terracotta',
      vi: 'Terracotta',
    },
    description: {
      light: {
        en: 'Warm parchment, terracotta & teal.',
        vi: 'Giấy kem ấm, đất nung và xanh ngọc.',
      },
      dark: {
        en: 'Deep charcoal, amber terracotta & teal.',
        vi: 'Than trầm, đất nung sáng và xanh ngọc.',
      },
    },
    swatches: {
      light: ['#faf7f2', '#b4532a', '#1f6f78'],
      dark: ['#131518', '#e68a5c', '#52b2bf'],
    },
  },
  {
    id: 'cobalt',
    name: {
      en: 'Cobalt',
      vi: 'Cobalt',
    },
    description: {
      light: {
        en: 'Alabaster paper, deep cobalt & cyan.',
        vi: 'Nền trắng xanh, coban và lục lam.',
      },
      dark: {
        en: 'Midnight slate, soft cobalt & cyan.',
        vi: 'Xanh đá tối, coban sáng và lục lam.',
      },
    },
    swatches: {
      light: ['#f7f9fc', '#2354c5', '#0f766e'],
      dark: ['#0e1420', '#6ea0ff', '#4fd1c5'],
    },
  },
  {
    id: 'sage',
    name: {
      en: 'Sage',
      vi: 'Sage',
    },
    description: {
      light: {
        en: 'Soft vellum, botanical sage & ochre.',
        vi: 'Nền ngà nhẹ, xanh thảo mộc và vàng đất.',
      },
      dark: {
        en: 'Deep forest slate, sage & warm ochre.',
        vi: 'Xanh rừng tối, thảo mộc và vàng đất.',
      },
    },
    swatches: {
      light: ['#f6f8f4', '#2d6a4f', '#b07d2b'],
      dark: ['#111814', '#6fcf97', '#e2b15b'],
    },
  },
  {
    id: 'plum',
    name: {
      en: 'Plum',
      vi: 'Plum',
    },
    description: {
      light: {
        en: 'Ivory linen, archival plum & indigo.',
        vi: 'Nền ngà, mận trầm và xanh chàm.',
      },
      dark: {
        en: 'Dark aubergine, soft plum & indigo.',
        vi: 'Tím than, mận sáng và xanh chàm.',
      },
    },
    swatches: {
      light: ['#fbf8fa', '#862e5d', '#4854a8'],
      dark: ['#171219', '#e07bb0', '#8f9df5'],
    },
  },
  {
    id: 'mono',
    name: {
      en: 'Mono',
      vi: 'Mono',
    },
    description: {
      light: {
        en: 'Monochrome ink with vermilion accent.',
        vi: 'Mực đơn sắc, điểm nhấn đỏ cam.',
      },
      dark: {
        en: 'Obsidian ground with amber accent.',
        vi: 'Nền đen nhám, điểm nhấn cam nhạt.',
      },
    },
    swatches: {
      light: ['#ffffff', '#18181b', '#c2410c'],
      dark: ['#101012', '#f4f4f5', '#fb923c'],
    },
  },
];

export const DEFAULT_PALETTE: PaletteId = 'cartographer';

export function isPaletteId(value: string | null | undefined): value is PaletteId {
  return PALETTES.some((p) => p.id === value);
}
