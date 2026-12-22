import { useState } from 'react';
import type { Garland, LightAnim, Pet, SceneLight, TreeLook, TreeType } from '../types';
import { CheckIcon, FloorIcon, LightsIcon, OrnamentIcon, ShareIcon, TopperIcon } from './Icons';
import { useToast } from './ui';
import { FLOORS_OPTIONS, GARLAND_OPTIONS, LIGHT_ANIMS, LIGHTS_OPTIONS, ORNAMENTS_OPTIONS, PETS_OPTIONS, SCENE_LIGHTS, SPIN_SPEED_MAX, SPIN_SPEED_MIN, SPIN_SPEED_STEP, TREE_COLORS, TREE_TYPE_OPTIONS, TOPPERS, TOPPER_SIZES, WALL_TONES, normalizeSpinSpeed } from '../lib/catalog';
import { useT } from '../lib/i18n';
import { copyText } from '../lib/shareCard';
import { patternUrl } from '../lib/patternCode';

function LightLevelIcon({ type }: { type: SceneLight }) {
  const base = {
    width: 28,
    height: 28,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  if (type === 'bright') {
    return (
      <svg aria-hidden="true" {...base}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4" />
      </svg>
    );
  }
  if (type === 'soft') {
    return (
      <svg aria-hidden="true" {...base}>
        <circle cx="12" cy="10.5" r="4" />
        <path d="M12 2.5V4M4.2 10.5H6M18 10.5h1.8M6 5l1.2 1.2M18 5l-1.2 1.2M4 19h16" />
      </svg>
    );
  }
  if (type === 'golden') {
    return (
      <svg aria-hidden="true" {...base}>
        <circle cx="12" cy="13" r="4" />
        <path d="M3 19h18M12 4v2.2M5.3 8.3l1.5 1.5M18.7 8.3l-1.5 1.5M8.5 4.6l.7 1.6M15.5 4.6l-.7 1.6" />
      </svg>
    );
  }
  if (type === 'night') {
    return (
      <svg aria-hidden="true" {...base}>
        <path d="M18.5 14.6A7 7 0 0 1 9.4 5.5a7 7 0 1 0 9.1 9.1z" />
        <path d="M17 5.2v2M16 6.2h2M20.4 10.4v1.6M19.6 11.2h1.6" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" {...base}>
      <path d="M4 17h16M7 17a5 5 0 0 1 10 0M12 7v2M5.6 10.2l1.4 1M18.4 10.2L17 11.2" />
    </svg>
  );
}

function GarlandIcon({ type }: { type: Garland }) {
  const base = {
    width: 28,
    height: 28,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  if (type === 'ninguna') {
    return (
      <svg aria-hidden="true" {...base}>
        <path d="M4 15c3 3 13 3 16 0" strokeDasharray="1 3.4" />
        <path d="M5 5l14 14" />
      </svg>
    );
  }
  if (type === 'perlas') {
    return (
      <svg aria-hidden="true" {...base}>
        <path d="M3 13c4-5 14-5 18 0" strokeWidth={1} />
        <circle cx="5.5" cy="12.2" r="1.9" />
        <circle cx="10" cy="9.8" r="1.9" />
        <circle cx="14.6" cy="9.8" r="1.9" />
        <circle cx="19" cy="12.2" r="1.9" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" {...base}>
      <path d="M3 13c4-5 14-5 18 0" strokeWidth={1} />
      <ellipse cx="5.8" cy="12" rx="2.1" ry="2.4" />
      <ellipse cx="12" cy="9.8" rx="2.1" ry="2.6" />
      <ellipse cx="18.2" cy="12" rx="2.1" ry="2.4" />
    </svg>
  );
}

function TreeTypeIcon({ type }: { type: TreeType }) {
  const base = {
    width: 28,
    height: 28,
    viewBox: '0 0 24 24',
    fill: 'currentColor',
  };
  if (type === 'grande') {
    return (
      <svg aria-hidden="true" {...base}>
        <path d="M12 1.6 16.3 7.5h-2.4l3.6 5.1h-2.8l4.1 6.1H5.2l4.1-6.1H6.5l3.6-5.1H7.7L12 1.6Z" />
        <rect x="10.7" y="19.1" width="2.6" height="2.8" rx="0.4" />
      </svg>
    );
  }
  if (type === 'esbelto') {
    return (
      <svg aria-hidden="true" {...base}>
        <path d="M12 1.2 14.6 7h-1.3l2.2 5h-1.7l2.5 5.8H7.7L10.2 12H8.5l2.2-5H9.4L12 1.2Z" />
        <rect x="11.1" y="18.6" width="1.8" height="3.3" rx="0.4" />
      </svg>
    );
  }
  if (type === 'gordo') {
    return (
      <svg aria-hidden="true" {...base}>
        <path d="M12 2.4 16.6 8.4h-2.6l4.2 5.1h-3.1l4.4 5.6H4.5l4.4-5.6H5.8l4.2-5.1H7.4L12 2.4Z" />
        <rect x="10.4" y="19.1" width="3.2" height="2.6" rx="0.4" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" {...base}>
      <path d="M12 2.6 15.1 8.2h-1.9l2.9 4.8h-2.2l3.3 5.6H6.8l3.3-5.6H7.9l2.9-4.8H8.9L12 2.6Z" />
      <rect x="10.9" y="19.1" width="2.2" height="2.6" rx="0.4" />
    </svg>
  );
}

function PetIcon({ type }: { type: Pet }) {
  const base = {
    'aria-hidden': true,
    width: 28,
    height: 28,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  if (type === 'ninguna') {
    return (
      <svg {...base}>
        <circle cx="12" cy="12" r="8" strokeDasharray="2 2.8" />
        <path d="M6.8 6.8l10.4 10.4" />
      </svg>
    );
  }
  if (type === 'gato') {
    return (
      <svg {...base}>
        <path d="M5.5 9.7 4.7 4.6l4 2.7c2-.6 4.5-.6 6.5 0l4-2.7-.8 5.1c1 1.1 1.6 2.5 1.6 4 0 3-2.7 5.2-6 5.2s-6-2.2-6-5.2c0-1.5.6-2.9 1.5-4Z" />
        <path d="M9.6 10.8h.01M14.4 10.8h.01" strokeWidth={2.6} />
        <path d="M11.1 13.1h1.8l-.9 1Z" fill="currentColor" stroke="none" />
        <path d="M12 14.1v1.1M12 15.2c-.7.8-1.4.8-2.1.2M12 15.2c.7.8 1.4.8 2.1.2" />
        <path d="M8.5 18.1c-.2 1.1-.8 1.9-1.7 2.2M15.5 18.1c.2 1.1.8 1.9 1.7 2.2M16.4 16.7c1.9-.5 2.8.4 2.7 2.2-.1 1.3-.8 2-1.9 2.1" />
      </svg>
    );
  }
  if (type === 'perro') {
    return (
      <svg {...base}>
        <path d="M8.1 6.6c-1.7-.7-3.1.2-3.4 2.2-.2 1.5.2 3 .9 4.2M15.9 6.6c1.7-.7 3.1.2 3.4 2.2.2 1.5-.2 3-.9 4.2" />
        <path d="M8.4 7.3c.9-1.5 2.1-2.2 3.6-2.2s2.7.7 3.6 2.2c1.2 2 1.4 4.5.6 6.4-.8 1.9-2.4 3-4.2 3s-3.4-1.1-4.2-3c-.8-1.9-.6-4.4.6-6.4Z" />
        <path d="M9.8 10.4h.01M14.2 10.4h.01" strokeWidth={2.6} />
        <ellipse cx="12" cy="12.6" rx="1.2" ry=".9" fill="currentColor" stroke="none" />
        <path d="M12 13.5v.8M12 14.3c-.7.7-1.4.7-2 .1M12 14.3c.7.7 1.4.7 2 .1M8.3 16.7c-.2 2.2 0 3.8.9 4.7h5.6c.9-.9 1.1-2.5.9-4.7" />
      </svg>
    );
  }
  if (type === 'conejo') {
    return (
      <svg {...base}>
        <path d="M9.6 8.3C8.4 6 8.5 3.5 9.6 2.8c1.1-.3 1.9 1.4 2 3.7.1.8.1 1.5 0 2.2M14.4 8.3c1.2-2.3 1.1-4.8 0-5.5-1.1-.3-1.9 1.4-2 3.7-.1.8-.1 1.5 0 2.2" />
        <path d="M12 8.1a4.3 4.3 0 0 1 4.2 4.4c0 2.6-1.9 4.4-4.2 4.4s-4.2-1.8-4.2-4.4A4.3 4.3 0 0 1 12 8.1Z" />
        <path d="M9.9 11.7h.01M14.1 11.7h.01" strokeWidth={2.5} />
        <path d="M11.3 13.5h1.4l-.7.8Z" fill="currentColor" stroke="none" />
        <path d="M8.8 16.2c-.9 1.7-1 3.8-.4 5.1h7.2c.6-1.3.5-3.4-.4-5.1" />
        <circle cx="18.2" cy="15.7" r="1.7" />
      </svg>
    );
  }
  return (
    <svg {...base}>
      <path d="M7.5 8.5 6 3.7l4.2 2.4c1.2-.4 2.4-.6 3.6-.6s2.4.2 3.6.6L18 3.7l-1.5 4.8c1 1.1 1.6 2.5 1.6 4 0 .5-.1 1-.3 1.5-1 2.3-3.1 3.6-5.8 3.6s-4.8-1.3-5.8-3.6a3.9 3.9 0 0 1-.3-1.5c0-1.5.6-2.9 1.6-4Z" />
      <path d="M9.7 10.8h.01M14.3 10.8h.01" strokeWidth={2.6} />
      <path d="M11.2 12.8h1.6l-.8 1Z" fill="currentColor" stroke="none" />
      <path d="M8.5 16.9c-.2 1.5.1 2.9.8 4.3M15.5 16.9c.2 1.5-.1 2.9-.8 4.3M16.8 16.1c2.5-.7 4 .6 3.4 3.1-.4 1.7-1.6 2.7-3.2 2.9" />
    </svg>
  );
}

type LookKey = keyof TreeLook;

export function LookEditor({
  look,
  onChange,
  idPrefix = 'look',
  ownerName = '',
  showPattern = true,
}: {
  look: TreeLook;
  onChange: (next: TreeLook) => void;
  idPrefix?: string;
  ownerName?: string;
  /** Show the \"Share this look\" link row. Hidden in the pre-creation drawer. */
  showPattern?: boolean;
}) {
  const t = useT();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const fromName = ownerName.trim().slice(0, 40);
  const update = <K extends LookKey>(key: K, value: TreeLook[K]) => onChange({ ...look, [key]: value });

  async function copyPattern() {
    const ok = await copyText(patternUrl(look, fromName || undefined));
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
    toast(t.pattern?.copyToast ?? 'Look link copied. Send it to someone you like.', { tone: 'success' });
  }
  const treeType = look.treeType ?? 'clasico';
  const treeTypeName = t.treeType?.opts?.[treeType] ?? treeType;
  const pet = look.pet ?? 'ninguna';
  const petName = t.pet?.opts?.[pet] ?? pet;
  const colorName = t.look?.colors?.[look.color] ?? look.color;
  const topperName = t.look?.toppers?.[look.topper] ?? look.topper;
  const topperSizeName = t.topperSize?.opts?.[look.topperSize] ?? look.topperSize;
  const lightsName = t.look?.lightsOpts?.[look.lights] ?? look.lights;
  const ornamentsName = t.look?.ornamentsOpts?.[look.ornaments] ?? look.ornaments;
  const floorName = t.look?.floorOpts?.[look.floor] ?? look.floor;
  const lightName = t.scene?.lightOpts?.[look.light] ?? look.light;
  const wallName = t.scene?.wallOpts?.[look.wall] ?? look.wall;
  const garlandName = t.scene?.garlandOpts?.[look.garland] ?? look.garland;
  const snowName = t.scene?.snow ?? 'Falling snow';
  const spinName = t.scene?.spin ?? 'Spin the tree';
  const spinSpeedLabel = t.scene?.spinSpeed ?? 'Rotation speed';
  const lightAnim: LightAnim = look.lightAnim ?? (look.blink ? 'blink' : 'twinkle');
  const lightAnimName = t.lightAnim?.opts?.[lightAnim] ?? lightAnim;
  const spinOn = look.spin ?? true;
  const spinSpeed = normalizeSpinSpeed(look.spinSpeed ?? 1);
  const speedReadout = `${Number(spinSpeed.toFixed(2))}×`;
  const lightsLit = look.lights !== 'ninguna';
  const sceneSummary = [
    lightName,
    wallName,
    garlandName,
    look.snow ? snowName : null,
    lightsLit ? lightAnimName : null,
    spinOn ? (spinSpeed === 1 ? spinName : `${spinName} ${speedReadout}`) : null,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="look-editor">
      <fieldset className="look-group">
        <legend className="group-label">
          {t.treeType?.label ?? 'Tree'} <span className="group-value">{treeTypeName}</span>
        </legend>
        <div className="opt-grid opt-grid--4">
          {TREE_TYPE_OPTIONS.map((o) => (
            <label key={o.id} className={`opt opt--icon ${treeType === o.id ? 'is-selected' : ''}`}>
              <input
                type="radio"
                name={`${idPrefix}-tree-type`}
                checked={treeType === o.id}
                onChange={() => update('treeType', o.id)}
              />
              <TreeTypeIcon type={o.id} />
              <span>{t.treeType?.opts?.[o.id] ?? o.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="look-group">
        <legend className="group-label">
          {t.look?.color ?? 'Glaze'} <span className="group-value">{colorName}</span>
        </legend>
        <div className="swatches" role="radiogroup" aria-label={t.look?.color ?? 'Glaze'}>
          {TREE_COLORS.map((c) => {
            const selected = look.color === c.id;
            return (
              <label
                key={c.id}
                className={`swatch ${selected ? 'is-selected' : ''}`}
                style={{ ['--swatch' as string]: c.hex }}
                title={t.look?.colors?.[c.id] ?? c.name}
              >
                <input
                  type="radio"
                  name={`${idPrefix}-color`}
                  checked={selected}
                  onChange={() => update('color', c.id)}
                  aria-label={t.look?.colors?.[c.id] ?? c.name}
                />
                <span className="swatch__dot" aria-hidden />
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="look-group">
        <legend className="group-label">
          {t.look?.topper ?? 'Topper'} <span className="group-value">{topperName}</span>
        </legend>
        <div className="opt-grid opt-grid--5">
          {TOPPERS.map((o) => (
            <label key={o.id} className={`opt opt--icon ${look.topper === o.id ? 'is-selected' : ''}`}>
              <input
                type="radio"
                name={`${idPrefix}-topper`}
                checked={look.topper === o.id}
                onChange={() => update('topper', o.id)}
              />
              <TopperIcon type={o.id} />
              <span>{t.look?.toppers?.[o.id] ?? o.name}</span>
            </label>
          ))}
        </div>
        <div className="size-row">
          <span className="size-row__label" id={`${idPrefix}-topper-size-label`}>
            {t.topperSize?.label ?? 'Topper size'} <span className="group-value">{topperSizeName}</span>
          </span>
          <div className="opt-grid opt-grid--3 size-row__opts" role="radiogroup" aria-labelledby={`${idPrefix}-topper-size-label`}>
            {TOPPER_SIZES.map((o) => (
              <label key={o.id} className={`opt opt--text ${look.topperSize === o.id ? 'is-selected' : ''}`}>
                <input
                  type="radio"
                  name={`${idPrefix}-topper-size`}
                  checked={look.topperSize === o.id}
                  onChange={() => update('topperSize', o.id)}
                />
                <span>{t.topperSize?.opts?.[o.id] ?? o.name}</span>
              </label>
            ))}
          </div>
        </div>
      </fieldset>

      <fieldset className="look-group">
        <legend className="group-label">
          {t.look?.lights ?? 'Lights'} <span className="group-value">{lightsName}</span>
        </legend>
        <div className="opt-grid opt-grid--3">
          {LIGHTS_OPTIONS.map((o) => (
            <label key={o.id} className={`opt opt--icon ${look.lights === o.id ? 'is-selected' : ''}`}>
              <input
                type="radio"
                name={`${idPrefix}-lights`}
                checked={look.lights === o.id}
                onChange={() => update('lights', o.id)}
              />
              <LightsIcon type={o.id} />
              <span>{t.look?.lightsOpts?.[o.id] ?? o.name}</span>
            </label>
          ))}
        </div>
        <div className="size-row">
          <span className="size-row__label" id={`${idPrefix}-light-anim-label`}>
            {t.lightAnim?.label ?? 'Light animation'}{' '}
            <span className="group-value">{lightsLit ? lightAnimName : '—'}</span>
          </span>
          <div
            className="opt-grid opt-grid--4 size-row__opts"
            role="radiogroup"
            aria-labelledby={`${idPrefix}-light-anim-label`}
          >
            {LIGHT_ANIMS.map((o) => (
              <label
                key={o.id}
                className={`opt opt--text ${lightsLit && lightAnim === o.id ? 'is-selected' : ''} ${!lightsLit ? 'is-disabled' : ''}`}
              >
                <input
                  type="radio"
                  name={`${idPrefix}-light-anim`}
                  disabled={!lightsLit}
                  checked={lightsLit && lightAnim === o.id}
                  onChange={() => onChange({ ...look, lightAnim: o.id, blink: o.id === 'blink' })}
                />
                <span>{t.lightAnim?.opts?.[o.id] ?? o.name}</span>
              </label>
            ))}
          </div>
        </div>
        <label className="check-row check-row--tight">
          <input type="checkbox" checked={spinOn} onChange={(e) => update('spin', e.target.checked)} />
          <span className="check-box" aria-hidden>
            <CheckIcon size={13} />
          </span>
          <span>{spinName}</span>
        </label>
        <div className={`spin-speed ${spinOn ? '' : 'is-disabled'}`}>
          <div className="spin-speed__head">
            <label htmlFor={`${idPrefix}-spin-speed`}>{spinSpeedLabel}</label>
            <span className="spin-speed__value">{speedReadout}</span>
          </div>
          <input
            id={`${idPrefix}-spin-speed`}
            type="range"
            min={SPIN_SPEED_MIN}
            max={SPIN_SPEED_MAX}
            step={SPIN_SPEED_STEP}
            value={spinSpeed}
            disabled={!spinOn}
            onChange={(e) => update('spinSpeed', Number(e.target.value))}
            aria-label={spinSpeedLabel}
            aria-valuetext={speedReadout}
          />
          <div className="spin-speed__ends" aria-hidden>
            <span>{Number(SPIN_SPEED_MIN.toFixed(2))}×</span>
            <span>{Number(SPIN_SPEED_MAX.toFixed(2))}×</span>
          </div>
        </div>
      </fieldset>

      <fieldset className="look-group">
        <legend className="group-label">
          {t.look?.ornaments ?? 'Ornaments'} <span className="group-value">{ornamentsName}</span>
        </legend>
        <div className="opt-grid opt-grid--3">
          {ORNAMENTS_OPTIONS.map((o) => (
            <label key={o.id} className={`opt opt--icon ${look.ornaments === o.id ? 'is-selected' : ''}`}>
              <input
                type="radio"
                name={`${idPrefix}-ornaments`}
                checked={look.ornaments === o.id}
                onChange={() => update('ornaments', o.id)}
              />
              <OrnamentIcon type={o.id} />
              <span>{t.look?.ornamentsOpts?.[o.id] ?? o.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="look-group">
        <legend className="group-label">
          {t.look?.floor ?? 'Floor'} <span className="group-value">{floorName}</span>
        </legend>
        <div className="opt-grid opt-grid--5">
          {FLOORS_OPTIONS.map((o) => (
            <label key={o.id} className={`opt opt--icon ${look.floor === o.id ? 'is-selected' : ''}`}>
              <input
                type="radio"
                name={`${idPrefix}-floor`}
                checked={look.floor === o.id}
                onChange={() => update('floor', o.id)}
              />
              <FloorIcon type={o.id} />
              <span>{t.look?.floorOpts?.[o.id] ?? o.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="look-group">
        <legend className="group-label">
          {t.pet?.label ?? 'Pet'} <span className="group-value">{petName}</span>
        </legend>
        <div className="opt-grid opt-grid--5">
          {PETS_OPTIONS.map((o) => (
            <label key={o.id} className={`opt opt--icon ${pet === o.id ? 'is-selected' : ''}`}>
              <input
                type="radio"
                name={`${idPrefix}-pet`}
                checked={pet === o.id}
                onChange={() => update('pet', o.id)}
              />
              <PetIcon type={o.id} />
              <span>{t.pet?.opts?.[o.id] ?? o.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* Scene controls are always visible in the editor — nothing to unfold. */}
      <section className="scene-details scene-section" aria-labelledby={`${idPrefix}-scene-title`}>
        <div className="scene-section__head">
          <h3 className="scene-section__title" id={`${idPrefix}-scene-title`}>
            {t.scene?.title ?? 'Scene'}
          </h3>
          <span className="scene-section__summary">{sceneSummary}</span>
        </div>
        <div className="scene-body">
          <fieldset className="look-group">
            <legend className="group-label">
              {t.scene?.light ?? 'Main light'} <span className="group-value">{lightName}</span>
            </legend>
            <div className="opt-grid opt-grid--5">
              {SCENE_LIGHTS.map((o) => (
                <label key={o.id} className={`opt opt--icon ${look.light === o.id ? 'is-selected' : ''}`}>
                  <input
                    type="radio"
                    name={`${idPrefix}-scene-light`}
                    checked={look.light === o.id}
                    onChange={() => update('light', o.id)}
                  />
                  <LightLevelIcon type={o.id} />
                  <span>{t.scene?.lightOpts?.[o.id] ?? o.name}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="look-group">
            <legend className="group-label">
              {t.scene?.wall ?? 'Wall'} <span className="group-value">{wallName}</span>
            </legend>
            <div className="swatches" role="radiogroup" aria-label={t.scene?.wall ?? 'Wall'}>
              {WALL_TONES.map((c) => {
                const selected = look.wall === c.id;
                return (
                  <label
                    key={c.id}
                    className={`swatch ${selected ? 'is-selected' : ''}`}
                    style={{ ['--swatch' as string]: c.hex }}
                    title={t.scene?.wallOpts?.[c.id] ?? c.name}
                  >
                    <input
                      type="radio"
                      name={`${idPrefix}-scene-wall`}
                      checked={selected}
                      onChange={() => update('wall', c.id)}
                      aria-label={t.scene?.wallOpts?.[c.id] ?? c.name}
                    />
                    <span className="swatch__dot" aria-hidden />
                  </label>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="look-group">
            <legend className="group-label">
              {t.scene?.garland ?? 'Garland'} <span className="group-value">{garlandName}</span>
            </legend>
            <div className="opt-grid opt-grid--3">
              {GARLAND_OPTIONS.map((o) => (
                <label key={o.id} className={`opt opt--icon ${look.garland === o.id ? 'is-selected' : ''}`}>
                  <input
                    type="radio"
                    name={`${idPrefix}-scene-garland`}
                    checked={look.garland === o.id}
                    onChange={() => update('garland', o.id)}
                  />
                  <GarlandIcon type={o.id} />
                  <span>{t.scene?.garlandOpts?.[o.id] ?? o.name}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <label className="check-row scene-snow">
            <input type="checkbox" checked={look.snow} onChange={(e) => update('snow', e.target.checked)} />
            <span className="check-box" aria-hidden>
              <CheckIcon size={13} />
            </span>
            <span>{snowName}</span>
          </label>
        </div>
      </section>

      {showPattern && (
        <div className="pattern-row">
          <div className="pattern-row__text">
            <span className="pattern-row__label">{t.pattern?.shareTitle ?? 'Share this look'}</span>
            <span className="pattern-row__hint">
              {fromName
                ? ((t.pattern?.shareHintNamed as ((name: string) => string) | undefined)?.(fromName) ??
                    `It arrives as a little gift from ${fromName}.`)
                : (t.pattern?.shareHint ?? 'Send the whole tree to someone. It stays theirs to make their own.')}
            </span>
          </div>
          <button
            type="button"
            className={`btn btn--ghost btn--sm pattern-row__copy ${copied ? 'is-copied' : ''}`}
            onClick={copyPattern}
          >
            {copied ? <CheckIcon size={14} /> : <ShareIcon size={14} />}
            {copied ? (t.pattern?.copied ?? 'Link copied') : (t.pattern?.copy ?? 'Copy link')}
          </button>
        </div>
      )}
    </div>
  );
}
