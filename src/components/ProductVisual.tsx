import { useState } from 'react';
import { CatalogItem } from '../types/party';

interface ProductVisualProps {
  item: CatalogItem;
  className?: string;
  compact?: boolean;
}

function MotifArtwork({ item }: { item: CatalogItem }) {
  const accent = item.accentHex;
  const muted = '#8A94A3';

  switch (item.motif) {
    case 'plates':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          <ellipse cx="90" cy="86" rx="50" ry="14" fill="rgba(20,24,31,0.06)" />
          <ellipse cx="90" cy="80" rx="48" ry="16" fill="#FFFFFF" stroke={accent} strokeWidth="1.5" />
          <ellipse cx="90" cy="70" rx="46" ry="15" fill="#FFFFFF" stroke={accent} strokeWidth="1.5" />
          <ellipse cx="90" cy="60" rx="42" ry="14" fill="#FFFFFF" stroke={accent} strokeWidth="1.5" />
          <ellipse cx="90" cy="60" rx="30" ry="9" fill="none" stroke={accent} strokeOpacity="0.35" strokeWidth="1" />
        </svg>
      );
    case 'napkins':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          <rect x="46" y="42" width="76" height="62" rx="3" fill="rgba(20,24,31,0.05)" transform="rotate(-6 84 73)" />
          <rect x="52" y="34" width="76" height="62" rx="3" fill="#FFFFFF" stroke="#D7DCE2" strokeWidth="1.2" transform="rotate(-6 90 65)" />
          <rect x="58" y="38" width="74" height="58" rx="3" fill="#FFFFFF" stroke="#CBD2D9" strokeWidth="1.2" transform="rotate(3 95 67)" />
          <line x1="65" y1="84" x2="124" y2="87" stroke={accent} strokeWidth="2.5" strokeDasharray="4 3" />
          <line x1="66" y1="45" x2="126" y2="48" stroke={accent} strokeWidth="1" strokeOpacity="0.45" />
        </svg>
      );
    case 'cups':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          <g transform="translate(50,32)">
            <path d="M8 10 L36 10 L32 76 L12 76 Z" fill="#FFFFFF" fillOpacity="0.85" stroke={accent} strokeWidth="1.4" />
            <line x1="15" y1="12" x2="17" y2="74" stroke={accent} strokeOpacity="0.35" strokeWidth="1" />
            <line x1="22" y1="12" x2="22" y2="74" stroke={accent} strokeOpacity="0.35" strokeWidth="1" />
            <line x1="29" y1="12" x2="27" y2="74" stroke={accent} strokeOpacity="0.35" strokeWidth="1" />
            <ellipse cx="22" cy="10" rx="14" ry="3.5" fill="none" stroke={accent} strokeWidth="1.2" />
          </g>
          <g transform="translate(92,40)">
            <path d="M6 8 L38 8 L34 68 L10 68 Z" fill={accent} fillOpacity="0.14" stroke={accent} strokeWidth="1.4" />
            <line x1="14" y1="10" x2="16" y2="66" stroke={accent} strokeOpacity="0.4" strokeWidth="1" />
            <line x1="22" y1="10" x2="22" y2="66" stroke={accent} strokeOpacity="0.4" strokeWidth="1" />
            <line x1="30" y1="10" x2="28" y2="66" stroke={accent} strokeOpacity="0.4" strokeWidth="1" />
            <ellipse cx="22" cy="8" rx="16" ry="3.5" fill="none" stroke={accent} strokeWidth="1.2" />
          </g>
        </svg>
      );
    case 'coupes':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          {[58, 122].map((cx) => (
            <g key={cx}>
              <path d={`M${cx - 24} 42 Q${cx - 22} 66 ${cx} 68 Q${cx + 22} 66 ${cx + 24} 42 Z`} fill="#FFFFFF" stroke={accent} strokeWidth="1.4" />
              <ellipse cx={cx} cy="42" rx="24" ry="5" fill="#F8FAFC" stroke={accent} strokeWidth="1.2" />
              <line x1={cx} y1="68" x2={cx} y2="102" stroke={accent} strokeWidth="1.8" />
              <ellipse cx={cx} cy="102" rx="14" ry="3.5" fill="#FFFFFF" stroke={accent} strokeWidth="1.4" />
              <line x1={cx - 10} y1="45" x2={cx - 8} y2="64" stroke={accent} strokeOpacity="0.28" strokeWidth="1" />
              <line x1={cx} y1="46" x2={cx} y2="66" stroke={accent} strokeOpacity="0.28" strokeWidth="1" />
              <line x1={cx + 10} y1="45" x2={cx + 8} y2="64" stroke={accent} strokeOpacity="0.28" strokeWidth="1" />
            </g>
          ))}
        </svg>
      );
    case 'cutlery':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          {/* Fork */}
          <g stroke={accent} strokeWidth="2.2" fill="none" strokeLinecap="round">
            <line x1="62" y1="60" x2="62" y2="104" />
            <path d="M55 34 L55 50 Q55 59 62 60 Q69 59 69 50 L69 34" strokeWidth="1.6" />
            <line x1="62" y1="34" x2="62" y2="59" strokeWidth="1.6" />
          </g>
          {/* Knife */}
          <path d="M89 33 Q97 44 95 66 L91 66 L91 104 L89 104 Z" fill={accent} fillOpacity="0.16" stroke={accent} strokeWidth="1.6" />
          {/* Spoon */}
          <ellipse cx="118" cy="46" rx="9" ry="13" fill={accent} fillOpacity="0.12" stroke={accent} strokeWidth="1.6" />
          <line x1="118" y1="59" x2="118" y2="104" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'candles':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          {[
            { x: 58, h: 66 },
            { x: 90, h: 78 },
            { x: 122, h: 58 },
          ].map(({ x, h }) => (
            <g key={x}>
              <rect x={x - 3.5} y={102 - h} width="7" height={h} rx="2" fill={accent} fillOpacity="0.85" />
              <ellipse cx={x} cy="102" rx="11" ry="3.5" fill="#B89B5E" />
              <path d={`M${x} ${90 - h} Q${x + 4} ${96 - h} ${x} ${100 - h} Q${x - 4} ${96 - h} ${x} ${90 - h} Z`} fill="#E0A13B" />
            </g>
          ))}
        </svg>
      );
    case 'lights':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          <path d="M18 36 Q90 88 162 36" fill="none" stroke="#2D333B" strokeWidth="1.6" />
          {[36, 62, 90, 118, 144].map((x, idx) => {
            const y = [51, 61, 64, 61, 51][idx];
            return (
              <g key={x}>
                <line x1={x} y1={y} x2={x} y2={y + 8} stroke="#2D333B" strokeWidth="1.5" />
                <circle cx={x} cy={y + 15} r="8" fill="#FDE68A" stroke={accent} strokeWidth="1.2" />
                <circle cx={x - 2} cy={y + 13} r="2.5" fill="#FFFFFF" fillOpacity="0.7" />
              </g>
            );
          })}
        </svg>
      );
    case 'garland':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          <path d="M16 42 Q90 78 164 42" fill="none" stroke={muted} strokeWidth="1.3" />
          {[42, 66, 90, 114, 138].map((x, idx) => {
            const y = [56, 65, 68, 65, 56][idx];
            const fill = idx % 2 === 0 ? accent : idx === 1 ? '#CBD5E1' : '#FFFFFF';
            return (
              <g key={x}>
                <circle cx={x} cy={y + 12} r="13" fill={fill} stroke={accent} strokeWidth="1.2" strokeOpacity="0.45" />
                <line x1={x} y1={y - 1} x2={x} y2={y + 25} stroke={accent} strokeOpacity="0.35" strokeWidth="1" />
                <line x1={x - 12} y1={y + 12} x2={x + 12} y2={y + 12} stroke={accent} strokeOpacity="0.25" strokeWidth="1" />
              </g>
            );
          })}
        </svg>
      );
    case 'balloons':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          <circle cx="58" cy="70" r="20" fill="#DDE6E2" stroke={accent} strokeWidth="1" strokeOpacity="0.35" />
          <circle cx="76" cy="52" r="24" fill={accent} fillOpacity="0.82" />
          <circle cx="104" cy="48" r="18" fill="#E8E4DB" stroke="#B8B1A2" strokeWidth="1" />
          <circle cx="122" cy="68" r="21" fill="#FFFFFF" stroke="#CBD2D9" strokeWidth="1.2" />
          <circle cx="94" cy="72" r="14" fill="#9BB3AA" />
          <circle cx="70" cy="84" r="11" fill="#FFFFFF" stroke="#CBD2D9" strokeWidth="1" />
          <circle cx="109" cy="84" r="12" fill={accent} fillOpacity="0.55" />
        </svg>
      );
    case 'runner':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          <rect x="28" y="42" width="124" height="52" rx="4" fill="#FFFFFF" stroke="#D5DAE1" strokeWidth="1.2" />
          <rect x="28" y="56" width="124" height="24" fill={accent} fillOpacity="0.2" stroke={accent} strokeWidth="1.2" />
          <line x1="36" y1="68" x2="144" y2="68" stroke={accent} strokeOpacity="0.45" strokeDasharray="3 4" />
        </svg>
      );
    case 'vases':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          {[48, 76, 104, 132].map((x, idx) => {
            const topY = [62, 50, 68, 56][idx];
            return (
              <g key={x}>
                <line x1={x} y1={topY} x2={x - (idx % 2 === 0 ? 5 : -4)} y2={topY - 22} stroke="#1B5E4B" strokeWidth="1.4" />
                <ellipse cx={x - (idx % 2 === 0 ? 7 : -6)} cy={topY - 18} rx="4" ry="2" fill="#1B5E4B" fillOpacity="0.65" />
                <path d={`M${x - 6} ${topY} L${x + 6} ${topY} L${x + 9} 96 Q${x} 100 ${x - 9} 96 Z`} fill="#FFFFFF" stroke={accent} strokeWidth="1.3" />
              </g>
            );
          })}
        </svg>
      );
    case 'disco':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          <circle cx="90" cy="68" r="34" fill="#E2E8F0" stroke={accent} strokeWidth="1.4" />
          {[-20, -8, 4, 16].map((dy) => (
            <ellipse key={dy} cx="90" cy={68 + dy} rx={Math.sqrt(34 * 34 - dy * dy)} ry="4" fill="none" stroke="#FFFFFF" strokeWidth="1.2" />
          ))}
          {[-16, 0, 16].map((dx) => (
            <ellipse key={dx} cx="90" cy="68" rx={Math.abs(dx) + 8} ry="34" fill="none" stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="1" />
          ))}
          <rect x="76" y="54" width="10" height="8" fill="#FFFFFF" fillOpacity="0.85" />
          <rect x="94" y="68" width="9" height="8" fill="#CBD5E1" />
          <rect x="72" y="76" width="8" height="7" fill="#FFFFFF" fillOpacity="0.65" />
        </svg>
      );
    case 'grazing':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          <rect x="34" y="42" width="112" height="58" rx="6" fill="#FFFFFF" stroke={accent} strokeWidth="1.5" />
          <circle cx="64" cy="66" r="14" fill={accent} fillOpacity="0.16" stroke={accent} strokeWidth="1.2" />
          <circle cx="118" cy="78" r="12" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1.2" />
          <rect x="86" y="50" width="22" height="16" rx="2" fill="#EFEAE0" stroke="#A89F91" strokeWidth="1" />
          <rect x="89" y="54" width="22" height="16" rx="2" fill="#FFFFFF" stroke="#A89F91" strokeWidth="1" />
          <circle cx="60" cy="87" r="4" fill={accent} />
          <circle cx="69" cy="89" r="3.5" fill={accent} fillOpacity="0.7" />
        </svg>
      );
    case 'crackers':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          {[52, 74, 96].map((x, idx) => (
            <g key={x} transform={`rotate(${idx * 4 - 4} ${x + 15} 70)`}>
              <rect x={x} y="44" width="32" height="46" rx="3" fill={idx === 1 ? '#FFFFFF' : '#F4ECE0'} stroke={accent} strokeWidth="1.3" />
              <circle cx={x + 10} cy="58" r="1.4" fill={accent} />
              <circle cx={x + 22} cy="62" r="1.4" fill={accent} />
              <circle cx={x + 14} cy="74" r="1.4" fill={accent} />
              <circle cx={x + 24} cy="78" r="1.4" fill={accent} />
            </g>
          ))}
        </svg>
      );
    case 'popcorn':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          <circle cx="78" cy="48" r="9" fill="#FFFFFF" stroke={accent} strokeWidth="1.2" />
          <circle cx="91" cy="44" r="10" fill="#FEF3C7" stroke={accent} strokeWidth="1.2" />
          <circle cx="103" cy="49" r="8" fill="#FFFFFF" stroke={accent} strokeWidth="1.2" />
          <path d="M64 52 L116 52 L106 102 L74 102 Z" fill="#FFFFFF" stroke={accent} strokeWidth="1.5" />
          <line x1="78" y1="52" x2="82" y2="102" stroke={accent} strokeOpacity="0.35" strokeWidth="6" />
          <line x1="94" y1="52" x2="94" y2="102" stroke={accent} strokeOpacity="0.35" strokeWidth="6" />
        </svg>
      );
    case 'macarons':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          {[
            { x: 64, y: 66, c: '#D9E5C9' },
            { x: 96, y: 66, c: '#F8EED1' },
            { x: 80, y: 82, c: '#E7EBF0' },
            { x: 112, y: 82, c: '#D9E5C9' },
          ].map(({ x, y, c }, i) => (
            <g key={i}>
              <rect x={x - 16} y={y - 8} width="32" height="10" rx="5" fill={c} stroke={accent} strokeWidth="1.1" />
              <line x1={x - 14} y1={y + 3} x2={x + 14} y2={y + 3} stroke="#FFFFFF" strokeWidth="2.5" />
              <rect x={x - 16} y={y + 4} width="32" height="8" rx="4" fill={c} stroke={accent} strokeWidth="1.1" />
            </g>
          ))}
        </svg>
      );
    case 'tarts':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          {[62, 92, 122].map((x) => (
            <g key={x}>
              <path d={`M${x - 14} 66 L${x + 14} 66 L${x + 11} 82 L${x - 11} 82 Z`} fill="#E8D8C3" stroke={accent} strokeWidth="1.2" />
              <ellipse cx={x} cy="66" rx="14" ry="4" fill={accent} fillOpacity="0.82" />
              <circle cx={x - 3} cy="64" r="3" fill="#9F1239" />
              <circle cx={x + 4} cy="64" r="2.5" fill="#BE123C" />
            </g>
          ))}
        </svg>
      );
    case 'drinks':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          {[66, 90, 114].map((x, idx) => (
            <g key={x}>
              <path
                d={`M${x - 4} 32 L${x + 4} 32 L${x + 4} 46 L${x + 10} 58 L${x + 10} 100 L${x - 10} 100 L${x - 10} 58 L${x - 4} 46 Z`}
                fill={idx === 1 ? accent : '#FFFFFF'}
                fillOpacity={idx === 1 ? 0.25 : 0.9}
                stroke={accent}
                strokeWidth="1.4"
              />
              <rect x={x - 8} y="68" width="16" height="16" rx="1" fill="#FFFFFF" fillOpacity="0.7" />
            </g>
          ))}
        </svg>
      );
    case 'carafe':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          <path d="M74 34 L106 34 L100 50 L114 98 Q90 104 66 98 L80 50 Z" fill={accent} fillOpacity="0.75" stroke={accent} strokeWidth="1.5" />
          <path d="M74 34 L106 34 L100 50 L80 50 Z" fill="#FFFFFF" fillOpacity="0.8" stroke={accent} strokeWidth="1.2" />
          <ellipse cx="90" cy="34" rx="16" ry="3.5" fill="#FFFFFF" stroke={accent} strokeWidth="1.2" />
        </svg>
      );
    case 'garnish':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          {[
            { cx: 70, cy: 66, r: 22, c: '#F59E0B' },
            { cx: 108, cy: 70, r: 20, c: '#84CC16' },
            { cx: 90, cy: 52, r: 16, c: '#EA580C' },
          ].map(({ cx, cy, r, c }, i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r={r} fill={c} fillOpacity="0.22" stroke={accent} strokeWidth="1.3" />
              <circle cx={cx} cy={cy} r={r - 4} fill="none" stroke={accent} strokeOpacity="0.45" strokeDasharray="3 3" />
              <line x1={cx - r + 4} y1={cy} x2={cx + r - 4} y2={cy} stroke={accent} strokeOpacity="0.3" />
              <line x1={cx} y1={cy - r + 4} x2={cx} y2={cy + r - 4} stroke={accent} strokeOpacity="0.3" />
            </g>
          ))}
        </svg>
      );
    case 'icebucket':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          <rect x="64" y="42" width="52" height="58" rx="4" fill="#E2E8F0" stroke={accent} strokeWidth="1.5" />
          <ellipse cx="90" cy="42" rx="26" ry="6" fill="#FFFFFF" stroke={accent} strokeWidth="1.4" />
          <line x1="60" y1="54" x2="64" y2="54" stroke={accent} strokeWidth="3" strokeLinecap="round" />
          <line x1="116" y1="54" x2="120" y2="54" stroke={accent} strokeWidth="3" strokeLinecap="round" />
          <line x1="100" y1="26" x2="90" y2="45" stroke={accent} strokeWidth="2.2" />
        </svg>
      );
    case 'seeds':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          <rect x="52" y="34" width="52" height="68" rx="3" fill="#FFFFFF" stroke={accent} strokeWidth="1.3" transform="rotate(-6 78 68)" />
          <rect x="74" y="34" width="52" height="68" rx="3" fill="#FFFFFF" stroke={accent} strokeWidth="1.4" transform="rotate(4 100 68)" />
          <path d="M100 54 Q108 62 100 78 Q92 62 100 54 Z" fill={accent} fillOpacity="0.72" />
          <line x1="100" y1="78" x2="100" y2="88" stroke={accent} strokeWidth="1.4" />
        </svg>
      );
    case 'votives':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          {[62, 114].map((x) => (
            <g key={x}>
              <rect x={x - 16} y="54" width="32" height="42" rx="4" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="1.4" />
              <rect x={x - 12} y="68" width="24" height="16" rx="1" fill="#FFFFFF" stroke={accent} strokeOpacity="0.35" strokeWidth="1" />
              <ellipse cx={x} cy="54" rx="16" ry="4" fill="#FFFFFF" stroke={accent} strokeWidth="1.2" />
            </g>
          ))}
        </svg>
      );
    case 'oliveoil':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          {[72, 108].map((x) => (
            <g key={x}>
              <rect x={x - 4} y="32" width="8" height="14" rx="1" fill="#D4C5A9" stroke={accent} strokeWidth="1.1" />
              <rect x={x - 12} y="46" width="24" height="54" rx="6" fill={accent} fillOpacity="0.75" stroke={accent} strokeWidth="1.3" />
              <rect x={x - 10} y="62" width="20" height="22" rx="1" fill="#FFFFFF" fillOpacity="0.9" />
            </g>
          ))}
        </svg>
      );
    case 'trivia':
    case 'cards':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          <rect x="46" y="42" width="76" height="52" rx="4" fill="#FFFFFF" stroke={muted} strokeWidth="1.2" transform="rotate(-7 84 68)" />
          <rect x="58" y="42" width="76" height="52" rx="4" fill="#FFFFFF" stroke={accent} strokeWidth="1.5" transform="rotate(3 96 68)" />
          <line x1="72" y1="60" x2="116" y2="62" stroke={accent} strokeWidth="1.6" />
          <line x1="72" y1="70" x2="104" y2="72" stroke={muted} strokeWidth="1.2" />
        </svg>
      );
    case 'guestbook':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          <rect x="50" y="34" width="80" height="68" rx="4" fill={accent} fillOpacity="0.2" stroke={accent} strokeWidth="1.5" />
          <line x1="66" y1="34" x2="66" y2="102" stroke={accent} strokeWidth="1.3" />
          <rect x="76" y="54" width="38" height="22" rx="2" fill="#FFFFFF" stroke={accent} strokeOpacity="0.4" strokeWidth="1" />
        </svg>
      );
    case 'tray':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          <rect x="34" y="54" width="112" height="36" rx="18" fill="#FFFFFF" stroke={accent} strokeWidth="1.5" />
          <rect x="46" y="62" width="88" height="20" rx="10" fill="none" stroke={accent} strokeOpacity="0.4" strokeWidth="1.1" />
        </svg>
      );
    case 'cakestand':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          <ellipse cx="90" cy="54" rx="48" ry="10" fill="#FFFFFF" stroke={accent} strokeWidth="1.5" />
          <path d="M82 64 L98 64 L104 98 L76 98 Z" fill="#FFFFFF" stroke={accent} strokeWidth="1.5" />
          <ellipse cx="90" cy="98" rx="20" ry="4" fill="#FFFFFF" stroke={accent} strokeWidth="1.4" />
        </svg>
      );
    case 'chiller':
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          <path d="M44 50 L136 50 L124 98 L56 98 Z" fill="#DCE3E9" stroke={accent} strokeWidth="1.5" />
          <ellipse cx="90" cy="50" rx="46" ry="7" fill="#FFFFFF" stroke={accent} strokeWidth="1.4" />
          <path d="M40 58 Q32 58 34 66" fill="none" stroke={accent} strokeWidth="2" />
          <path d="M140 58 Q148 58 146 66" fill="none" stroke={accent} strokeWidth="2" />
        </svg>
      );
    case 'liners':
    default:
      return (
        <svg viewBox="0 0 180 135" className="w-full h-full" aria-hidden="true">
          <rect x="60" y="38" width="60" height="62" rx="6" fill={accent} fillOpacity="0.16" stroke={accent} strokeWidth="1.5" />
          <line x1="72" y1="54" x2="108" y2="54" stroke={accent} strokeWidth="1.4" />
          <line x1="72" y1="68" x2="100" y2="68" stroke={accent} strokeOpacity="0.55" strokeWidth="1.2" />
          <circle cx="90" cy="84" r="7" fill="#FFFFFF" stroke={accent} strokeWidth="1.2" />
        </svg>
      );
  }
}

export function ProductVisual({ item, className = '', compact = false }: ProductVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (item.imageUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-mist ${className}`}>
        <img
          src={item.imageUrl}
          alt={item.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center ${className}`}
      style={{ backgroundColor: item.surfaceHex }}
    >
      <div className={compact ? 'w-4/5 h-4/5' : 'w-3/4 h-3/4 transition-transform duration-300 ease-out group-hover:scale-[1.04]'}>
        <MotifArtwork item={item} />
      </div>
      {!compact && (
        <span className="absolute bottom-3 left-3 text-[11px] font-medium tracking-tight text-slate-muted">
          {item.colorway}
        </span>
      )}
    </div>
  );
}
