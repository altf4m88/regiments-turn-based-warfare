import { PORTRAITS } from '../assets/portraits';
import { Nation } from '../game/types';
import { useCustomPortrait } from './customPortraits';
import { TEAM } from './teamColors';

/** An officer's coat, collar and background, and the cockade on his hat (centre, then edge). */
const COAT: Record<Nation, { coat: string; facing: string; field: string; cockade: [string, string] }> = {
  british: { coat: '#9f1d1d', facing: '#f5d76e', field: '#3b1414', cockade: ['#111', '#555'] },
  french: { coat: '#1e3a8a', facing: '#e5e7eb', field: '#101b3d', cockade: ['#dc2626', '#fff'] },
  prussian: { coat: '#2b3a5c', facing: '#c8402f', field: '#1c1c20', cockade: ['#111', '#fff'] },
  russian: { coat: '#2f5a3c', facing: '#c8402f', field: '#12281a', cockade: ['#111', '#e08a1e'] },
  austrian: { coat: '#e4dfd2', facing: '#b0302a', field: '#3b2c14', cockade: ['#111', '#d9a93a'] },
  polish: { coat: '#24315f', facing: '#ad2446', field: '#2a1230', cockade: ['#fff', '#cbd5e1'] },
  spanish: { coat: '#2f4f96', facing: '#b5322b', field: '#33290f', cockade: ['#c0272d', '#e0504a'] },
  bavarian: { coat: '#5f83b8', facing: '#b3302a', field: '#12283a', cockade: ['#3f7dbd', '#fff'] },
  saxon: { coat: '#e6e2d8', facing: '#2c4a88', field: '#12332f', cockade: ['#fff', '#cbd5e1'] },
  swedish: { coat: '#2b3f75', facing: '#e0b43c', field: '#140a3a', cockade: ['#e6bd55', '#f3e0a8'] },
  portuguese: { coat: '#2f3d73', facing: '#f1ede1', field: '#3a1c15', cockade: ['#2f56a0', '#c0272d'] },
  danish: { coat: '#a32a2e', facing: '#7fb0d6', field: '#2a1626', cockade: ['#111', '#555'] },
  neapolitan: { coat: '#e4dfd2', facing: '#a0244f', field: '#3a1029', cockade: ['#a0244f', '#fff'] },
};

/**
 * A commander's bust: the portrait the player gave them, else the game's portrait of a
 * historical commander, else an officer's silhouette in the colours of their army
 * (bicorne, high collar, epaulettes).
 */
export function CommanderPortrait({ name, nation, size = 48, className = '' }: { name: string; nation: Nation; size?: number; className?: string }) {
  const custom = useCustomPortrait(name);
  const src = custom ?? PORTRAITS[name];
  const ring = Math.max(2, Math.round(size / 24));
  const style = { width: size, height: size, boxShadow: `0 0 0 ${ring}px ${TEAM[nation].ring}` };
  if (src) {
    return <img src={src} alt={name} title={name} width={size} height={size} draggable={false} className={'rounded-full object-cover shrink-0 bg-[#141414] ' + className} style={style} />;
  }
  const c = COAT[nation];
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} role="img" aria-label={name} className={'rounded-full shrink-0 ' + className} style={style}>
      <title>{name}</title>
      <rect width="64" height="64" fill={c.field} />
      {/* coat, collar and epaulettes */}
      <path d="M8 64c1-12 9-19 24-19s23 7 24 19z" fill={c.coat} />
      <path d="M24 45l8 9 8-9-3-3h-10z" fill={c.facing} />
      <path d="M10 53c3-4 8-6 12-6l-1 4c-4 0-8 1-11 2z M54 53c-3-4-8-6-12-6l1 4c4 0 8 1 11 2z" fill="#d4a017" />
      {/* head */}
      <ellipse cx="32" cy="32" rx="8.5" ry="10" fill="#e8c9a8" />
      <path d="M26 39c2 4 10 4 12 0v6h-12z" fill="#e8c9a8" />
      {/* bicorne */}
      <path d="M11 25c6-2 12-12 21-12s15 10 21 12c-6 1-13 0-21 0s-15 1-21 0z" fill="#111" />
      <circle cx="44" cy="20" r="2.4" fill={c.cockade[0]} stroke={c.cockade[1]} strokeWidth="1" />
    </svg>
  );
}
