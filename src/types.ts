export type TreeColor = 'pino' | 'salvia' | 'tinta' | 'lacre' | 'marfil' | 'morado' | 'rosado' | 'cian' | 'lavanda' | 'esmeralda' | 'nevado' | 'champan' | 'hielo' | 'carbon' | 'plata';
export type TreeType = 'clasico' | 'grande' | 'esbelto' | 'gordo';
export type Pet = 'ninguna' | 'gato' | 'perro' | 'conejo' | 'zorro';
export type Topper = 'rombo' | 'estrella' | 'corazon' | 'luna' | 'flor';
export type TopperSize = 'small' | 'medium' | 'large';
export type Lights = 'calidas' | 'colores' | 'ninguna';
export type LightAnim = 'steady' | 'twinkle' | 'blink' | 'chase';
export type Ornaments = 'cristal' | 'antiguas' | 'ceramica' | 'bastones' | 'galletas' | 'ninguna';
export type Floor = 'yeso' | 'madera' | 'hierba' | 'nieve' | 'faldon';
export type SceneLight = 'bright' | 'soft' | 'golden' | 'dusk' | 'night';
export type WallTone = 'crema' | 'salvia' | 'arcilla';
export type Garland = 'ninguna' | 'perlas' | 'madera';

export interface TreeLook {
  color: TreeColor;
  treeType: TreeType;
  /** Small pet companion sitting beside the tree. */
  pet: Pet;
  topper: Topper;
  topperSize: TopperSize;
  lights: Lights;
  ornaments: Ornaments;
  floor: Floor;
  light: SceneLight;
  wall: WallTone;
  garland: Garland;
  snow: boolean;
  /** Legacy on/off flag kept for old saved trees and links; mirrors lightAnim === 'blink'. */
  blink: boolean;
  /** How the string lights animate: steady glow, individual twinkle, all on/off blink, or a chasing wave. */
  lightAnim: LightAnim;
  /** Slowly rotate the tree (with its garland and topper) for a display-stand feel. */
  spin: boolean;
  /** Rotation speed multiplier for the spinning tree (0.25–2.5, default 1). */
  spinSpeed: number;
}

export type GiftShape = 'cubo' | 'alta' | 'sobre' | 'sombrerera' | 'petardo' | 'bolsa' | 'plana';
export type GiftMaterial = 'terciopelo' | 'ceramica' | 'laton' | 'kraft' | 'madera' | 'punto' | 'botanico' | 'marmol' | 'holografico' | 'estampado' | 'rayas' | 'escoces' | 'copos';
export type GiftColor = 'rojo' | 'lacre' | 'terracota' | 'rosado' | 'mostaza' | 'salvia' | 'esmeralda' | 'pino' | 'cian' | 'celeste' | 'tinta' | 'lavanda' | 'morado' | 'ciruela' | 'marfil' | 'carbon';
export type RibbonColor = 'laton' | 'plata' | 'marfil' | 'rosado' | 'lacre' | 'pino' | 'carbon';

export interface GiftDraft {
  shape: GiftShape;
  material: GiftMaterial;
  color: GiftColor;
  ribbon: RibbonColor;
}

export type Occasion = 'navidad' | 'cumple' | 'anonuevo' | 'aniversario' | 'porque';

export interface GiftData extends GiftDraft {
  id: string;
  createdAt: string;
  from?: string;
  signed?: boolean;
  opened?: boolean;
  locked?: boolean;
  message?: string | null;
  thanks?: string | null;
}

export interface TreeData {
  id: string;
  ownerName: string;
  createdAt: string;
  unlockAt: string;
  lang?: string;
  occasion?: Occasion;
  look: TreeLook;
  /** Selected background-music track ids from the music library (max 3). */
  music?: string[];
  maxGifts?: number;
}

/** One uploaded background-music track (served by GET /api/music). */
export interface MusicTrack {
  id: string;
  title: string;
  artist?: string | null;
  url: string;
  mimeType?: string;
  durationSeconds?: number | null;
}

export interface TreeResponse {
  isOwner: boolean;
  unlocked: boolean;
  tree: TreeData;
  gifts: GiftData[];
  serverNow: string;
}

export interface SavedTreeInfo {
  name: string;
  at: string;
}

export interface SentGift {
  giftId: string;
  token: string;
  at: string;
  from: string;
  shape: GiftShape;
  material: GiftMaterial;
  color: GiftColor;
  ribbon: RibbonColor;
}

export type Locale = 'en' | 'es' | 'pt' | 'fr' | 'de' | 'it' | 'ja' | 'zh' | 'ko' | 'hi' | 'ru' | 'tr' | 'vi' | 'id';

export interface SiteConfig {
  turnstileEnabled: boolean;
  turnstileSiteKey: string;
  moderation: 'local';
  maxMessageLength: number;
  /** Maximum number of background songs a tree can pick. */
  maxMusic?: number;
}

export const DEFAULT_LOOK: TreeLook = {
  color: 'pino',
  treeType: 'clasico',
  pet: 'ninguna',
  topper: 'rombo',
  topperSize: 'small',
  lights: 'calidas',
  ornaments: 'cristal',
  floor: 'yeso',
  light: 'soft',
  wall: 'crema',
  garland: 'ninguna',
  snow: true,
  blink: false,
  lightAnim: 'twinkle',
  spin: true,
  spinSpeed: 1,
};
