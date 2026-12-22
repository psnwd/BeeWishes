import manifest from './cdnAssets.json';

type CdnAssetId = 'treeModel' | 'lottieWasm';
type CdnAsset = { url?: string };

const assets = manifest as Partial<Record<CdnAssetId, CdnAsset>>;

function resolveAsset(id: CdnAssetId, fallback: string, override?: string): string {
  const custom = override?.trim();
  if (custom) return custom;
  const url = assets[id]?.url;
  return typeof url === 'string' && url.startsWith('https://') ? url : fallback;
}

/**
 * The two heavy binaries (tree GLB ~416 KB, dotLottie WASM ~1.2 MB) are served
 * from UploadThing's CDN so the VPS origin does not pay for them on every cold
 * visit. `scripts/upload-static.mjs` (`pnpm assets:upload`) uploads the files
 * from /public and writes src/lib/cdnAssets.json.
 *
 * Fallbacks: missing manifest entry -> the local copy in /public.
 * Overrides: NEXT_PUBLIC_TREE_MODEL_URL / NEXT_PUBLIC_LOTTIE_WASM_URL.
 * Remember to keep the CSP connect-src allow-list (next.config.js) and the
 * service worker CDN hosts (public/sw.js) in sync if the CDN host changes.
 */
export const TREE_MODEL_URL = resolveAsset(
  'treeModel',
  '/models/christmas-tree.glb',
  process.env.NEXT_PUBLIC_TREE_MODEL_URL,
);

export const LOTTIE_WASM_URL = resolveAsset(
  'lottieWasm',
  '/lottie/dotlottie-player.wasm',
  process.env.NEXT_PUBLIC_LOTTIE_WASM_URL,
);
