import React, { useState } from 'react';
import { Shirt } from 'lucide-react';

interface FashionMediaProps {
  src?: string;
  alt: string;
  className?: string;
  aspect?: '3/4' | '4/3' | '1/1' | '16/9';
  label?: string;
}

function GarmentPlate({ plateKey, label }: { plateKey: string; label?: string }) {
  const variant = plateKey.replace('svg:', '');

  if (variant.includes('swatch')) {
    const tones: Record<string, { bg: string; weave: string; caption: string }> = {
      'silk-swatch': { bg: '#ECE4D4', weave: '#D5C9B2', caption: '22-Momme Mulberry Silk Satin' },
      'wool-swatch': { bg: '#323438', weave: '#484B51', caption: 'Super 120s Virgin Wool Twill' },
      'leather-swatch': { bg: '#2B211C', weave: '#42332B', caption: 'Full-Grain Vegetable-Tanned Calf' },
      'cotton-swatch': { bg: '#F4F4F5', weave: '#DCDCE0', caption: 'Two-Fold Egyptian Giza Poplin' },
    };
    const tone = tones[variant] || { bg: '#EAEAE6', weave: '#D1D1CB', caption: 'Atelier Textile Study' };
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center p-6 relative overflow-hidden"
        style={{ backgroundColor: tone.bg }}
      >
        <svg viewBox="0 0 240 240" className="w-3/4 h-3/4 opacity-60" aria-hidden="true">
          <defs>
            <pattern id={`weave-${variant}`} width="12" height="12" patternUnits="userSpaceOnUse">
              <path d="M0 6 H12 M6 0 V12" stroke={tone.weave} strokeWidth="1" />
            </pattern>
          </defs>
          <rect x="16" y="16" width="208" height="208" fill={`url(#weave-${variant})`} rx="2" />
          <rect x="16" y="16" width="208" height="208" fill="none" stroke={tone.weave} strokeWidth="1.5" />
        </svg>
        <span className="mt-3 text-[11px] tracking-[0.16em] uppercase text-neutral-600 bg-white/85 px-3 py-1">
          {tone.caption}
        </span>
      </div>
    );
  }

  const renderIllustration = () => {
    switch (variant) {
      case 'trench-coat':
        return (
          <svg viewBox="0 0 240 300" className="w-4/5 h-4/5 text-neutral-800" fill="none" aria-hidden="true">
            <path d="M88 38 L120 46 L152 38 L184 64 L204 198 L178 202 L166 106 L166 266 L74 266 L74 106 L62 202 L36 198 L56 64 Z" fill="#EFECE6" stroke="currentColor" strokeWidth="1.5" />
            <path d="M96 42 L120 112 L144 42" stroke="currentColor" strokeWidth="1.2" />
            <line x1="120" y1="112" x2="120" y2="266" stroke="currentColor" strokeWidth="1.1" />
            <rect x="74" y="148" width="92" height="12" fill="#E5DFD3" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="106" cy="128" r="2.2" fill="currentColor" />
            <circle cx="134" cy="128" r="2.2" fill="currentColor" />
            <circle cx="106" cy="178" r="2.2" fill="currentColor" />
            <circle cx="134" cy="178" r="2.2" fill="currentColor" />
          </svg>
        );
      case 'merino-knit':
        return (
          <svg viewBox="0 0 240 300" className="w-4/5 h-4/5 text-neutral-800" fill="none" aria-hidden="true">
            <path d="M86 52 C102 64, 138 64, 154 52 L192 78 L204 202 L176 205 L164 114 L164 252 L76 252 L76 114 L64 205 L36 202 L48 78 Z" fill="#1F1F23" stroke="currentColor" strokeWidth="1.5" />
            <path d="M86 52 C102 66, 138 66, 154 52" stroke="#D4D4D8" strokeWidth="1.5" />
            <line x1="76" y1="240" x2="164" y2="240" stroke="#52525B" strokeWidth="1.2" />
          </svg>
        );
      case 'pleated-trouser':
        return (
          <svg viewBox="0 0 240 300" className="w-4/5 h-4/5 text-neutral-800" fill="none" aria-hidden="true">
            <path d="M74 44 L166 44 L176 266 L132 266 L120 124 L108 266 L64 266 Z" fill="#37393E" stroke="currentColor" strokeWidth="1.5" />
            <line x1="74" y1="58" x2="166" y2="58" stroke="#A1A1AA" strokeWidth="1" />
            <line x1="100" y1="58" x2="92" y2="262" stroke="#71717A" strokeWidth="0.9" strokeDasharray="3 3" />
            <line x1="140" y1="58" x2="148" y2="262" stroke="#71717A" strokeWidth="0.9" strokeDasharray="3 3" />
          </svg>
        );
      case 'poplin-shirt':
        return (
          <svg viewBox="0 0 240 300" className="w-4/5 h-4/5 text-neutral-800" fill="none" aria-hidden="true">
            <path d="M90 42 L120 56 L150 42 L192 72 L204 204 L176 206 L166 112 L166 258 C136 268, 104 268, 74 258 L74 112 L64 206 L36 204 L48 72 Z" fill="#FFFFFF" stroke="currentColor" strokeWidth="1.5" />
            <path d="M90 42 L106 72 L120 56 L134 72 L150 42" stroke="currentColor" strokeWidth="1.2" />
            <line x1="120" y1="56" x2="120" y2="262" stroke="#D4D4D8" strokeWidth="1.2" />
          </svg>
        );
      case 'tote-interior':
        return (
          <svg viewBox="0 0 240 240" className="w-3/4 h-3/4 text-neutral-800" fill="none" aria-hidden="true">
            <path d="M84 82 C84 44, 156 44, 156 82" stroke="currentColor" strokeWidth="3" />
            <rect x="46" y="82" width="148" height="122" rx="4" fill="#18181B" stroke="currentColor" strokeWidth="1.5" />
            <line x1="66" y1="112" x2="174" y2="112" stroke="#52525B" strokeWidth="1" />
            <rect x="82" y="128" width="76" height="44" stroke="#71717A" strokeWidth="1" strokeDasharray="3 3" />
          </svg>
        );
      case 'boot-profile':
        return (
          <svg viewBox="0 0 240 200" className="w-3/4 h-3/4 text-neutral-800" fill="none" aria-hidden="true">
            <path d="M62 42 L128 42 L134 118 C154 128, 188 134, 198 152 L198 164 L54 164 L58 122 Z" fill="#3B261E" stroke="currentColor" strokeWidth="1.5" />
            <rect x="82" y="54" width="30" height="58" rx="10" fill="#1C1917" />
            <line x1="54" y1="168" x2="198" y2="168" stroke="currentColor" strokeWidth="4" />
          </svg>
        );
      default:
        return (
          <svg viewBox="0 0 240 300" className="w-4/5 h-4/5 text-neutral-800" fill="none" aria-hidden="true">
            <rect x="52" y="42" width="136" height="216" fill="#FAF8F5" stroke="#D4D4D8" strokeWidth="1.2" />
            <path d="M92 68 L148 68 L156 232 L84 232 Z" fill="#EAE6DF" stroke="currentColor" strokeWidth="1.2" />
            <line x1="120" y1="68" x2="120" y2="232" stroke="#A1A1AA" strokeWidth="0.9" strokeDasharray="4 4" />
          </svg>
        );
    }
  };

  return (
    <div className="w-full h-full bg-[#F4F4F5] flex flex-col items-center justify-center p-6 relative">
      {renderIllustration()}
      <span className="mt-2 text-[10px] tracking-[0.18em] uppercase text-neutral-500">
        {label || 'Studio Atelier Plate'}
      </span>
    </div>
  );
}

export function FashionMedia({
  src,
  alt,
  className = '',
  aspect = '3/4',
  label,
}: FashionMediaProps) {
  const [failed, setFailed] = useState(false);

  const aspectClass =
    aspect === '16/9'
      ? 'aspect-[16/9]'
      : aspect === '4/3'
        ? 'aspect-[4/3]'
        : aspect === '1/1'
          ? 'aspect-square'
          : 'aspect-[3/4]';

  const isSvgPlate = !src || src.startsWith('svg:') || failed;

  return (
    <div className={`relative overflow-hidden bg-[#F4F4F5] ${aspectClass} ${className}`}>
      {isSvgPlate ? (
        src && src.startsWith('svg:') ? (
          <GarmentPlate plateKey={src} label={label || alt} />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-neutral-100 to-neutral-200/70">
            <Shirt className="w-8 h-8 text-neutral-400 mb-3" strokeWidth={1.25} />
            <p className="text-xs font-medium text-neutral-700 max-w-[18ch]">{alt}</p>
          </div>
        )
      ) : (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover object-center transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
        />
      )}
    </div>
  );
}
