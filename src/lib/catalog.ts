import type { Floor, Garland, GiftColor, GiftMaterial, GiftShape, LightAnim, Lights, Ornaments, Pet, RibbonColor, SceneLight, Topper, TopperSize, TreeColor, TreeType, WallTone } from '../types';

export interface Swatch<T extends string> {
  id: T;
  hex: string;
  name: string;
}

export const TREE_COLORS: Swatch<TreeColor>[] = [
  { id: 'pino', hex: '#1f3a2e', name: 'Pine' },
  { id: 'salvia', hex: '#5e7a66', name: 'Sage' },
  { id: 'tinta', hex: '#22304a', name: 'Ink blue' },
  { id: 'lacre', hex: '#743029', name: 'Sealing red' },
  { id: 'marfil', hex: '#d9d1bf', name: 'Ivory' },
  { id: 'morado', hex: '#4a3050', name: 'Plum' },
  { id: 'rosado', hex: '#c08a8f', name: 'Pink' },
  { id: 'cian', hex: '#3d7a80', name: 'Teal' },
  { id: 'lavanda', hex: '#9890b8', name: 'Lavender' },
  { id: 'esmeralda', hex: '#23664a', name: 'Emerald' },
  { id: 'nevado', hex: '#e4e8e6', name: 'Snow' },
  { id: 'champan', hex: '#b39a68', name: 'Champagne' },
  { id: 'hielo', hex: '#9bbac9', name: 'Ice' },
  { id: 'carbon', hex: '#262521', name: 'Charcoal' },
  { id: 'plata', hex: '#a3a9ad', name: 'Silver' },
];

export const TREE_TYPE_OPTIONS: { id: TreeType; name: string }[] = [
  { id: 'clasico', name: 'Classic' },
  { id: 'grande', name: 'Grand' },
  { id: 'esbelto', name: 'Slim' },
  { id: 'gordo', name: 'Fat' },
];

export const TOPPERS: { id: Topper; name: string }[] = [
  { id: 'estrella', name: 'Star' },
  { id: 'rombo', name: 'Diamond' },
  { id: 'corazon', name: 'Heart' },
  { id: 'luna', name: 'Moon' },
  { id: 'flor', name: 'Flower' },
];

export const TOPPER_SIZES: { id: TopperSize; name: string }[] = [
  { id: 'small', name: 'Small' },
  { id: 'medium', name: 'Medium' },
  { id: 'large', name: 'Large' },
];

export const PETS_OPTIONS: { id: Pet; name: string }[] = [
  { id: 'ninguna', name: 'No pet' },
  { id: 'gato', name: 'Cat' },
  { id: 'perro', name: 'Dog' },
  { id: 'conejo', name: 'Rabbit' },
  { id: 'zorro', name: 'Fox' },
];

export const SPIN_SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5];
export const SPIN_SPEED_MIN = SPIN_SPEEDS[0];
export const SPIN_SPEED_MAX = SPIN_SPEEDS[SPIN_SPEEDS.length - 1];
export const SPIN_SPEED_STEP = 0.25;

/** Snap a rotation-speed value to the nearest supported 0.25× step. */
export function normalizeSpinSpeed(value: unknown): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : 1;
  const clamped = Math.min(SPIN_SPEED_MAX, Math.max(SPIN_SPEED_MIN, n));
  const snapped = SPIN_SPEED_MIN + Math.round((clamped - SPIN_SPEED_MIN) / SPIN_SPEED_STEP) * SPIN_SPEED_STEP;
  return Math.round(snapped * 100) / 100;
}

export const LIGHTS_OPTIONS: { id: Lights; name: string }[] = [
  { id: 'calidas', name: 'Warm' },
  { id: 'colores', name: 'Colorful' },
  { id: 'ninguna', name: 'No lights' },
];

export const LIGHT_ANIMS: { id: LightAnim; name: string }[] = [
  { id: 'steady', name: 'Steady' },
  { id: 'twinkle', name: 'Twinkle' },
  { id: 'blink', name: 'Blink' },
  { id: 'chase', name: 'Chase' },
];

export const ORNAMENTS_OPTIONS: { id: Ornaments; name: string }[] = [
  { id: 'cristal', name: 'Glass' },
  { id: 'antiguas', name: 'Vintage' },
  { id: 'ceramica', name: 'Ceramic' },
  { id: 'bastones', name: 'Candy canes' },
  { id: 'galletas', name: 'Gingerbread' },
  { id: 'ninguna', name: 'No ornaments' },
];

export const FLOORS_OPTIONS: { id: Floor; name: string }[] = [
  { id: 'yeso', name: 'Plaster' },
  { id: 'madera', name: 'Wood' },
  { id: 'hierba', name: 'Grass' },
  { id: 'nieve', name: 'Snow' },
  { id: 'faldon', name: 'Tree skirt' },
];

export const SCENE_LIGHTS: { id: SceneLight; name: string }[] = [
  { id: 'bright', name: 'Bright' },
  { id: 'soft', name: 'Soft' },
  { id: 'golden', name: 'Golden hour' },
  { id: 'dusk', name: 'Dusk' },
  { id: 'night', name: 'Night' },
];

export const WALL_TONES: Swatch<WallTone>[] = [
  { id: 'crema', hex: '#ece3d4', name: 'Cream' },
  { id: 'salvia', hex: '#cdd6c3', name: 'Sage' },
  { id: 'arcilla', hex: '#dbb8a0', name: 'Clay' },
];

export const GARLAND_OPTIONS: { id: Garland; name: string }[] = [
  { id: 'ninguna', name: 'None' },
  { id: 'perlas', name: 'Pearl' },
  { id: 'madera', name: 'Wood' },
];

export const wallHex = (id: WallTone | string): string => WALL_TONES.find((c) => c.id === id)?.hex ?? WALL_TONES[0].hex;

export const GIFT_SHAPES: { id: GiftShape; name: string }[] = [
  { id: 'cubo', name: 'Cube' },
  { id: 'alta', name: 'Tall' },
  { id: 'sobre', name: 'Envelope' },
  { id: 'sombrerera', name: 'Round box' },
  { id: 'petardo', name: 'Cracker' },
  { id: 'bolsa', name: 'Gift bag' },
  { id: 'plana', name: 'Flat' },
];

export const GIFT_MATERIALS: { id: GiftMaterial; name: string; note: string }[] = [
  { id: 'terciopelo', name: 'Velvet', note: 'soft nap' },
  { id: 'ceramica', name: 'Lacquer', note: 'high gloss' },
  { id: 'laton', name: 'Foil', note: 'mirror shine' },
  { id: 'kraft', name: 'Kraft', note: 'laid paper' },
  { id: 'madera', name: 'Wood', note: 'carved grain' },
  { id: 'punto', name: 'Knit', note: 'wool stitch' },
  { id: 'botanico', name: 'Botanical', note: 'pressed sprigs' },
  { id: 'marmol', name: 'Marbled', note: 'swirled ink' },
  { id: 'holografico', name: 'Holographic', note: 'iridescent' },
  { id: 'estampado', name: 'Polka dots', note: 'classic' },
  { id: 'rayas', name: 'Stripes', note: 'candy cane' },
  { id: 'escoces', name: 'Tartan', note: 'plaid' },
  { id: 'copos', name: 'Snowflakes', note: 'wintry' },
];

export const GIFT_COLORS: Swatch<GiftColor>[] = [
  { id: 'rojo', hex: '#B3202C', name: 'Red' },
  { id: 'lacre', hex: '#9E3326', name: 'Sealing red' },
  { id: 'terracota', hex: '#B4633F', name: 'Terracotta' },
  { id: 'rosado', hex: '#C98D93', name: 'Pink' },
  { id: 'mostaza', hex: '#C1963B', name: 'Mustard' },
  { id: 'salvia', hex: '#8EA08A', name: 'Sage' },
  { id: 'esmeralda', hex: '#2F7D5C', name: 'Emerald' },
  { id: 'pino', hex: '#2E4C3D', name: 'Pine' },
  { id: 'cian', hex: '#3F8188', name: 'Teal' },
  { id: 'celeste', hex: '#9FC6DC', name: 'Sky blue' },
  { id: 'tinta', hex: '#25334C', name: 'Ink blue' },
  { id: 'lavanda', hex: '#A39BC6', name: 'Lavender' },
  { id: 'morado', hex: '#583B6A', name: 'Purple' },
  { id: 'ciruela', hex: '#4D2A3B', name: 'Plum' },
  { id: 'marfil', hex: '#EFE7D8', name: 'Ivory' },
  { id: 'carbon', hex: '#27241F', name: 'Charcoal' },
];

export const RIBBON_COLORS: Swatch<RibbonColor>[] = [
  { id: 'laton', hex: '#C9A567', name: 'Brass' },
  { id: 'plata', hex: '#C4C6C4', name: 'Silver' },
  { id: 'marfil', hex: '#F3EDE2', name: 'Ivory' },
  { id: 'rosado', hex: '#D39CA2', name: 'Pink' },
  { id: 'lacre', hex: '#9E3326', name: 'Sealing red' },
  { id: 'pino', hex: '#2F5040', name: 'Pine' },
  { id: 'carbon', hex: '#27241F', name: 'Charcoal' },
];

export const colorHex = (id: TreeColor | string): string => TREE_COLORS.find((c) => c.id === id)?.hex ?? TREE_COLORS[0].hex;
export const giftColorHex = (id: GiftColor | string): string => GIFT_COLORS.find((c) => c.id === id)?.hex ?? '#9E3326';
export const ribbonHex = (id: RibbonColor | string): string => RIBBON_COLORS.find((c) => c.id === id)?.hex ?? RIBBON_COLORS[0].hex;

// Positions (angles from +Z, radius) for the hero display boxes on the home page.
export const HOME_GIFTS = [
  { id: 'm1', shape: 'cubo', material: 'botanico', color: 'lacre', ribbon: 'laton', angle: -1.18, radius: 2.34, rot: 0.35, scale: 1.16 },
  { id: 'm2', shape: 'alta', material: 'punto', color: 'salvia', ribbon: 'marfil', angle: -0.79, radius: 2.49, rot: -0.18, scale: 1.02 },
  { id: 'm3', shape: 'petardo', material: 'kraft', color: 'mostaza', ribbon: 'lacre', angle: -0.42, radius: 2.36, rot: 0.2, scale: 1.08 },
  { id: 'm4', shape: 'sombrerera', material: 'marmol', color: 'tinta', ribbon: 'laton', angle: 0.78, radius: 2.45, rot: -0.38, scale: 1.08 },
  { id: 'm5', shape: 'cubo', material: 'madera', color: 'lacre', ribbon: 'marfil', angle: 0.02, radius: 2.38, rot: -0.2, scale: 1.18 },
  { id: 'm6', shape: 'bolsa', material: 'kraft', color: 'marfil', ribbon: 'lacre', angle: 0.42, radius: 2.37, rot: 0.12, scale: 1.0 },
  { id: 'm7', shape: 'cubo', material: 'terciopelo', color: 'ciruela', ribbon: 'marfil', angle: 1.12, radius: 2.4, rot: 0.42, scale: 1.08 },
] as const;
