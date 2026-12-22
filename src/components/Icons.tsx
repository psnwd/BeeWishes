import type { CSSProperties } from 'react';
import type { Floor, GiftShape, Lights, Ornaments, Topper } from '../types';

interface IconProps {
  size?: number;
  className?: string;
  style?: CSSProperties;
  strokeWidth?: number;
}

function base(size = 20, className?: string, style?: CSSProperties) {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    style,
  };
}

export function HelpIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.6 9.2a2.5 2.5 0 1 1 3.9 2.1c-.9.6-1.5 1.1-1.5 2.2" />
      <circle cx="12" cy="17" r="0.7" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function VolumeIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <path d="M4 9.5h3.1L11.5 6v12L7.1 14.5H4z" />
      <path d="M15 9.2a4.2 4.2 0 0 1 0 5.6" />
      <path d="M17.8 6.7a8 8 0 0 1 0 10.6" />
    </svg>
  );
}

export function VolumeOffIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <path d="M4 9.5h3.1L11.5 6v12L7.1 14.5H4z" />
      <path d="M15.5 9.5l5 5M20.5 9.5l-5 5" />
    </svg>
  );
}

export function XIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function KeyIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <circle cx="8" cy="15.5" r="3.4" />
      <path d="M10.5 13L20 3.5M16.2 7.3l2.5 2.5M13.4 10.1l2.2 2.2" />
    </svg>
  );
}

export function ShareIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <path d="M12 15V4M8 7.5L12 3.5l4 4" />
      <path d="M5 12.5v5A2.5 2.5 0 0 0 7.5 20h9a2.5 2.5 0 0 0 2.5-2.5v-5" />
    </svg>
  );
}

export function LockIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.2" />
      <path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5" />
      <circle cx="12" cy="15.3" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function CheckIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <path d="M5 12.5l4.4 4.4L19 6.8" />
    </svg>
  );
}

export function ChevronDownIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

export function ArrowRightIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <path d="M4.5 12h15M13.5 6l6 6-6 6" />
    </svg>
  );
}

export function ArrowLeftIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <path d="M19.5 12h-15M10.5 6l-6 6 6 6" />
    </svg>
  );
}

export function CopyIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2.6" />
      <path d="M15.5 8.5V7A2.5 2.5 0 0 0 13 4.5H7A2.5 2.5 0 0 0 4.5 7v6A2.5 2.5 0 0 0 7 15.5h1.5" />
    </svg>
  );
}

export function DownloadIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <path d="M12 4v11M7.5 10.8L12 15.3l4.5-4.5" />
      <path d="M5 19.5h14" />
    </svg>
  );
}

export function HeartIcon({ size, className, style, filled }: IconProps & { filled?: boolean }) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)} fill={filled ? 'currentColor' : 'none'}>
      <path d="M12 20s-7.4-4.4-7.4-9.6A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.4 2.8C19.4 15.6 12 20 12 20z" />
    </svg>
  );
}

export function GiftIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <rect x="4" y="10.5" width="16" height="9.5" rx="1.8" />
      <path d="M3.5 7h17v3.5h-17zM12 7v13" />
      <path d="M12 7c-1.2-2.6-5.2-3.4-5.5-1.2C6.2 7.3 9.7 7 12 7zM12 7c1.2-2.6 5.2-3.4 5.5-1.2C17.8 7.3 14.3 7 12 7z" />
    </svg>
  );
}

export function PencilIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <path d="M4.5 19.5l1-4.2L16.2 4.6a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.7 18.5z" />
      <path d="M14.2 6.6l3.2 3.2" />
    </svg>
  );
}

export function MailIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.4" />
      <path d="M4.5 7.5l7.5 5.7 7.5-5.7" />
    </svg>
  );
}

export function SearchIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <circle cx="10.8" cy="10.8" r="5.8" />
      <path d="M15.2 15.2L20 20" />
    </svg>
  );
}

export function SparklesIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <path d="M11 3.5l1.6 4.2 4.2 1.6-4.2 1.6L11 15.1l-1.6-4.2-4.2-1.6 4.2-1.6z" />
      <path d="M18.2 14.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
    </svg>
  );
}

export function GlobeIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3.5 12h17M12 3c2.6 2.5 3.9 5.6 3.9 9s-1.3 6.5-3.9 9c-2.6-2.5-3.9-5.6-3.9-9S9.4 5.5 12 3z" />
    </svg>
  );
}

export function LinkIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <path d="M10.2 13.8a4 4 0 0 0 5.7 0l2.6-2.6a4 4 0 0 0-5.7-5.7l-1.5 1.5" />
      <path d="M13.8 10.2a4 4 0 0 0-5.7 0l-2.6 2.6a4 4 0 0 0 5.7 5.7l1.5-1.5" />
    </svg>
  );
}

export function TrashIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <path d="M4.5 6.5h15M9 6.5V4.8h6v1.7M7 6.5l.8 13h8.4l.8-13" />
      <path d="M10 10.5v5.5M14 10.5v5.5" />
    </svg>
  );
}

export function InfoIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5" />
      <circle cx="12" cy="7.7" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ClockIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 7.5V12l3 1.8" />
    </svg>
  );
}

/* ---------- Options icons (48px art) ---------- */

export function TopperIcon({ type, size = 30 }: { type: Topper; size?: number }) {
  const baseProps = { width: size, height: size, viewBox: '0 0 32 32', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  if (type === 'estrella') {
    return (
      <svg aria-hidden="true" {...baseProps}>
        <path d="M16 4.5l3.2 7.2 7.8.8-5.8 5.3 1.6 7.7L16 21.8l-6.8 3.7L10.8 17.8 5 12.5l7.8-.8z" />
      </svg>
    );
  }
  if (type === 'rombo') {
    return (
      <svg aria-hidden="true" {...baseProps}>
        <path d="M16 4l5 12-5 12-5-12z" />
        <path d="M16 4v24M11 16h10" opacity="0.45" />
      </svg>
    );
  }
  if (type === 'corazon') {
    return (
      <svg aria-hidden="true" {...baseProps}>
        <path d="M16 27S5.5 20.8 5.5 13.1A5.6 5.6 0 0 1 16 9.6a5.6 5.6 0 0 1 10.5 3.5C26.5 20.8 16 27 16 27z" />
      </svg>
    );
  }
  if (type === 'luna') {
    return (
      <svg aria-hidden="true" {...baseProps}>
        <path d="M22.5 21.5A10 10 0 0 1 10.5 7a8.8 8.8 0 1 0 12 14.5z" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" {...baseProps}>
      {Array.from({ length: 6 }).map((_, i) => {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        return <ellipse key={i} cx={16 + Math.cos(a) * 7.2} cy={16 + Math.sin(a) * 7.2} rx="5" ry="3.4" transform={`rotate(${(a * 180) / Math.PI + 90} ${16 + Math.cos(a) * 7.2} ${16 + Math.sin(a) * 7.2})`} />;
      })}
      <circle cx="16" cy="16" r="3" />
    </svg>
  );
}

export function LightsIcon({ type, size = 30 }: { type: Lights; size?: number }) {
  if (type === 'ninguna') {
    return (
      <svg aria-hidden="true" width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <path d="M4 12c5 6 9 6 12 0s7-6 12 0" opacity="0.35" />
        <path d="M10 23l12-12M22 23L10 11" opacity="0.7" />
      </svg>
    );
  }
  const colors = type === 'colores' ? ['#ff7b6b', '#ffd166', '#5ad8c2', '#7fb2ff', '#ff9dce'] : ['#ffe2a4', '#ffd085', '#fff2d6', '#ffc66c', '#ffe2a4'];
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 32 32" fill="none">
      <path d="M4 11c4 6 8 6 12 0s8-6 12 0" stroke="currentColor" strokeWidth="1.3" opacity="0.45" strokeLinecap="round" />
      {[6.5, 11, 16, 21, 25.5].map((x, i) => (
        <g key={i}>
          <circle cx={x} cy={16 + Math.abs(2 - i) * 0.9} r="3.1" fill={colors[i]} opacity="0.22" />
          <circle cx={x} cy={16 + Math.abs(2 - i) * 0.9} r="1.7" fill={colors[i]} />
        </g>
      ))}
    </svg>
  );
}

export function OrnamentIcon({ type, size = 30 }: { type: Ornaments; size?: number }) {
  if (type === 'ninguna') {
    return (
      <svg aria-hidden="true" width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <circle cx="16" cy="16" r="7" opacity="0.35" strokeDasharray="2 3" />
        <path d="M10 22l12-12" opacity="0.7" />
      </svg>
    );
  }
  if (type === 'bastones') {
    return (
      <svg aria-hidden="true" width={size} height={size} viewBox="0 0 32 32" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 27V11c0-4 2.6-6.5 6-6.5 3 0 5 1.8 5 4.6 0 2-1.4 3.4-3.4 3.4" stroke="#f6efe4" strokeWidth="4.2" />
        <path d="M13 27V11c0-4 2.6-6.5 6-6.5 3 0 5 1.8 5 4.6 0 2-1.4 3.4-3.4 3.4" stroke="#c63a32" strokeWidth="4.2" strokeDasharray="3.4 5.2" />
      </svg>
    );
  }
  if (type === 'galletas') {
    return (
      <svg aria-hidden="true" width={size} height={size} viewBox="0 0 32 32" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 4l3.1 6.9 7.4.8-5.5 5 1.6 7.4L16 20.5 9.4 24l1.6-7.4-5.5-5 7.4-.8z" fill="#8d5230" stroke="#5e341d" strokeWidth="1.3" />
        <circle cx="16" cy="14" r="1" fill="#f7efe0" />
        <circle cx="13" cy="16.5" r="0.9" fill="#f7efe0" />
        <circle cx="19" cy="16.5" r="0.9" fill="#f7efe0" />
      </svg>
    );
  }
  if (type === 'antiguas') {
    return (
      <svg aria-hidden="true" width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path d="M16 3.5v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="13.6" y="7" width="4.8" height="3.2" rx="1" fill="currentColor" opacity="0.65" />
        <path d="M16 10.2c5 0 8.3 4.3 7 9.3-1 3.8-3.6 7-7 7s-6-3.2-7-7c-1.3-5 2-9.3 7-9.3z" fill="#b78a4a" opacity="0.25" />
        <path d="M16 10.2c5 0 8.3 4.3 7 9.3-1 3.8-3.6 7-7 7s-6-3.2-7-7c-1.3-5 2-9.3 7-9.3z" stroke="#b78a4a" strokeWidth="1.5" />
        <path d="M10.5 16.5h11M10 19.5h12M11.2 22.5h9.6" stroke="#b78a4a" strokeWidth="1" opacity="0.65" />
      </svg>
    );
  }
  if (type === 'ceramica') {
    return (
      <svg aria-hidden="true" width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path d="M16 3.5v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="13.6" y="7" width="4.8" height="3.2" rx="1" fill="#c59a5b" />
        <circle cx="16" cy="19.2" r="8.2" fill="#b4372f" />
        <path d="M8.3 16.8c2.3 1 4.6-1.2 7.7 0s5.4 1 8.3 0" stroke="#f4ead7" strokeWidth="1.9" fill="none" />
        <path d="M8.8 22c2.2-.8 4.6 1 7.2 0s5.2-.8 7.5 0" stroke="#f4ead7" strokeWidth="1.9" fill="none" />
        <circle cx="16" cy="12.6" r="9" stroke="currentColor" strokeWidth="1.1" opacity="0.25" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 32 32" fill="none">
      <path d="M16 3.5v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="13.6" y="7" width="4.8" height="3.2" rx="1" fill="#c59a5b" />
      <circle cx="16" cy="19.2" r="8.2" fill="#c8443a" />
      <circle cx="16" cy="19.2" r="8.2" fill="url(#g1)" />
      <ellipse cx="13" cy="15.8" rx="2.6" ry="1.6" fill="#fff" opacity="0.55" transform="rotate(-28 13 15.8)" />
      <defs>
        <radialGradient id="g1" cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}

export function FloorIcon({ type, size = 30 }: { type: Floor; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 32 32', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (type === 'yeso') {
    return (
      <svg aria-hidden="true" {...common}>
        <ellipse cx="16" cy="20" rx="11.5" ry="4.2" />
        <path d="M5 20v-3.2c0-2.3 4.9-4.2 11-4.2s11 1.9 11 4.2V20" />
        <path d="M9.5 12.5l1-2M23 12l-.9-1.9M16 10.5v-2" opacity="0.55" />
      </svg>
    );
  }
  if (type === 'madera') {
    return (
      <svg aria-hidden="true" {...common}>
        <ellipse cx="16" cy="19.5" rx="11.5" ry="4.5" />
        <path d="M5 19.5v-3c0-2.4 4.9-4.4 11-4.4s11 2 11 4.4v3" />
        <path d="M8.5 18.2c2.5-1 4.7-1.2 7.5-1.2s5 .2 7.5 1.2M11 14.8c1.6-.4 3.2-.6 5-.6s3.4.2 5 .6" opacity="0.55" />
      </svg>
    );
  }
  if (type === 'hierba') {
    return (
      <svg aria-hidden="true" {...common}>
        <ellipse cx="16" cy="20" rx="11.5" ry="4.2" />
        <path d="M5 20v-3.2c0-2.3 4.9-4.2 11-4.2s11 1.9 11 4.2V20" />
        <path d="M8.5 16l-.5-2.6M11 14.2l.4-2.5M14 13.5l-.4-2.4M18.5 13.4l.5-2.5M21.5 14.2l-.4-2.5M24 15.8l.6-2.5M13 17.4l-.4-2M19 17.2l.4-2.1" opacity="0.65" />
      </svg>
    );
  }
  if (type === 'nieve') {
    return (
      <svg aria-hidden="true" {...common}>
        <path d="M4.5 20.5c1.2-4.5 5.4-6.6 11.5-6.6s10.3 2.1 11.5 6.6c0 2-5.1 3.5-11.5 3.5s-11.5-1.5-11.5-3.5z" />
        <path d="M10 12l1-2M16 10.2l-.8-2M22 12l.8-2M8 16.5h16" opacity="0.55" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" {...common}>
      <path d="M16 10.2c6 0 10.5 3 11.5 6-1 3.8-5.5 7-11.5 7s-10.5-3.2-11.5-7c1-3 5.5-6 11.5-6z" fill="#a23b2f" opacity="0.28" />
      <path d="M16 10.2c6 0 10.5 3 11.5 6-1 3.8-5.5 7-11.5 7s-10.5-3.2-11.5-7c1-3 5.5-6 11.5-6z" />
      <path d="M16 10.2v13M8.5 13.2c2 2 4 3.2 7.5 3.2s5.5-1.2 7.5-3.2" opacity="0.55" />
    </svg>
  );
}

export function ShapeIcon({ type, size = 32 }: { type: GiftShape; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 40 40', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  if (type === 'sombrerera') {
    return (
      <svg aria-hidden="true" {...common}>
        <rect x="9" y="16" width="22" height="15" rx="2.5" />
        <rect x="7.5" y="12" width="25" height="5" rx="2.2" />
        <path d="M20 12v19M14 8.5c1-1.8 4-2.4 5.4-.8M26 8.5c-1-1.8-4-2.4-5.4-.8" />
      </svg>
    );
  }
  if (type === 'sobre') {
    return (
      <svg aria-hidden="true" {...common}>
        <rect x="7" y="12.5" width="26" height="16" rx="1.8" />
        <path d="M7.6 14.2L20 23l12.4-8.8" />
        <circle cx="20" cy="24" r="2.8" />
        <path d="M20 22.4l.7 1.4 1.5.2-1.1 1 .3 1.5-1.4-.7-1.4.7.3-1.5-1.1-1 1.5-.2z" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (type === 'petardo') {
    return (
      <svg aria-hidden="true" {...common}>
        <rect x="13" y="15" width="14" height="11" rx="2.6" />
        <path d="M13 16.2l-6-3.2v15l6-3.2M27 16.2l6-3.2v15l-6-3.2" />
        <path d="M20 15v11M18 12.2c-.9-1.7-3.2-1.4-2.6.4M22 12.2c.9-1.7 3.2-1.4 2.6.4" />
      </svg>
    );
  }
  if (type === 'bolsa') {
    return (
      <svg aria-hidden="true" {...common}>
        <path d="M11 15.5h18l1.6 17H9.4z" />
        <path d="M11 19.5h18" />
        <path d="M15 15.5c0-3.6 2-5.6 5-5.6s5 2 5 5.6" />
        <path d="M20 12.6c-1.4-2.2-3.8-1.6-3 0M20 12.6c1.4-2.2 3.8-1.6 3 0" />
      </svg>
    );
  }
  const rect = type === 'alta' ? { x: 13.5, y: 8, width: 13, height: 24 } : type === 'plana' ? { x: 7.5, y: 15, width: 25, height: 13, rx: 2 } : { x: 10, y: 11, width: 20, height: 18, rx: 2.4 };
  return (
    <svg aria-hidden="true" {...common}>
      <rect {...rect} rx={2.2} />
      <path d={`M20 ${rect.y} v${rect.height}`} />
      <path d={`M14 ${rect.y + 2}c0-3 3-4.2 6-1.8 3-2.4 6-1.2 6 1.8`} />
    </svg>
  );
}

export function TreeMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <path d="M16 4l3.2 6.2h-6.4z" fill="#e9c47c" />
      <path d="M16 11l6.4 9.4H9.6z" fill="#cfe2d6" opacity="0.92" />
      <path d="M16 17.2l8 10.3H8z" fill="#f5f1e6" opacity="0.92" />
      <rect x="14.6" y="27" width="2.8" height="2.8" rx="0.7" fill="#b99658" />
    </svg>
  );
}

/* ---------------------------------- Music ----------------------------------- */

export function MusicIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)}>
      <path d="M9 17.5V6.2l10-2v11.3" />
      <circle cx="6.8" cy="17.6" r="2.3" />
      <circle cx="16.8" cy="15.6" r="2.3" />
    </svg>
  );
}

export function PlayIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)} fill="currentColor" stroke="none">
      <path d="M8 5.4v13.2a.6.6 0 0 0 .92.5l10.3-6.6a.6.6 0 0 0 0-1l-10.3-6.6A.6.6 0 0 0 8 5.4z" />
    </svg>
  );
}

export function PauseIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)} fill="currentColor" stroke="none">
      <rect x="6.6" y="5.2" width="3.8" height="13.6" rx="0.7" />
      <rect x="13.6" y="5.2" width="3.8" height="13.6" rx="0.7" />
    </svg>
  );
}

export function NextIcon({ size, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" {...base(size, className, style)} fill="currentColor" stroke="none">
      <path d="M5.6 6.1v11.8a.6.6 0 0 0 .93.5l8.7-5.9a.6.6 0 0 0 0-1L6.53 5.6a.6.6 0 0 0-.93.5z" />
      <rect x="16.2" y="5.6" width="2.2" height="12.8" rx="0.6" />
    </svg>
  );
}
