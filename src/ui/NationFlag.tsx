import { Nation } from '../game/types';

/** A spread eagle, with one head (Prussia, and Poland in white) or two (Russia). */
const Eagle = ({ heads, fill = '#1c1c20' }: { heads: 1 | 2; fill?: string }) => (
  <g fill={fill}>
    <path d="M15 8.4 12.6 6.6 7.2 4.4 6.4 9l3.2 1.6-1.2 2.6 4-.8 1 3.6h3.2l1-3.6 4 .8-1.2-2.6L23.6 9l-.8-4.6-5.4 2.2z" />
    {(heads === 1 ? [15] : [13.2, 16.8]).map(x => <circle key={x} cx={x} cy="5.6" r="1.5" />)}
  </g>
);

/** A small shield about the point (x, 10.4), left to be filled. */
const shieldPath = (x: number) => `M${x - 3.6} 5.8h7.2v5.2c0 2.4-1.6 3.8-3.6 4.6-2-.8-3.6-2.2-3.6-4.6z`;
const Crown = ({ x }: { x: number }) => <path d={`M${x - 2.6} 5.4 ${x - 3.1} 2.9l1.7 1.2L${x} 2.2l1.4 1.9 1.7-1.2-.5 2.5z`} fill="#d9a93a" />;

/** The small flag beside an army's name (decoration only), as its banners in camp: the Union, the tricolour, the eagles, and the rest. */
export function NationFlag({ nation, width = 30, className = '' }: { nation: Nation; width?: number; className?: string }) {
  return (
    <svg viewBox="0 0 30 20" width={width} height={(width * 2) / 3} aria-hidden className={'shrink-0 border border-[#141414]/40 ' + className}>
      {nation === 'british' && (
        <>
          <rect width="30" height="20" fill="#22408a" />
          <path d="M0 0 30 20M30 0 0 20" stroke="#f2f0ea" strokeWidth="3.6" />
          <path d="M15 0v20M0 10h30" stroke="#f2f0ea" strokeWidth="6" />
          <path d="M15 0v20M0 10h30" stroke="#c8102e" strokeWidth="3.2" />
        </>
      )}
      {nation === 'french' && (
        <>
          <rect width="10" height="20" fill="#1f3a8f" />
          <rect x="10" width="10" height="20" fill="#f4f1e8" />
          <rect x="20" width="10" height="20" fill="#c8102e" />
        </>
      )}
      {nation === 'prussian' && (
        <>
          <rect width="30" height="20" fill="#f2f0ea" />
          <path d="M0 1.4h30M0 18.6h30" stroke="#1c1c20" strokeWidth="2.8" />
          <Eagle heads={1} />
        </>
      )}
      {nation === 'russian' && (
        <>
          <rect width="30" height="20" fill="#e0b03a" />
          <Eagle heads={2} />
          <ellipse cx="15" cy="10" rx="1.4" ry="1.8" fill="#b22f26" />
        </>
      )}
      {nation === 'austrian' && (
        <>
          <rect width="30" height="10" fill="#26241f" />
          <rect y="10" width="30" height="10" fill="#e3b23c" />
          <path d={shieldPath(15)} fill="#b3242c" stroke="#d9a93a" strokeWidth="0.8" />
          <path d="M11.8 8.7h6.4v2.8h-6.4z" fill="#f2f0ea" />
          <Crown x={15} />
        </>
      )}
      {nation === 'polish' && (
        <>
          <rect width="30" height="20" fill="#a8213f" />
          <Eagle heads={1} fill="#f5f3ee" />
        </>
      )}
      {nation === 'spanish' && (
        <>
          <rect width="30" height="20" fill="#b3202c" />
          <rect y="5" width="30" height="10" fill="#efc33d" />
          <path d={shieldPath(12)} fill="#f2f0ea" stroke="#8a6426" strokeWidth="0.6" />
          <path d="M8.7 6.1H12v9.1c-1.8-.8-3.3-2.1-3.3-4.2z" fill="#b3202c" />
          <Crown x={12} />
        </>
      )}
      {nation === 'bavarian' && (
        <>
          <rect width="30" height="20" fill="#f4f3ee" />
          {[0, 1, 2].flatMap(j => [-1, 0, 1, 2, 3, 4].map(i => (
            <path key={`${i} ${j}`} d={`M${i * 7.5 + j * 4 - 2} ${j * 10 - 5}l5.75 5-1.75 5-5.75-5z`} fill="#3f7dbd" />
          )))}
        </>
      )}
      {nation === 'saxon' && (
        <>
          <rect width="30" height="20" fill="#e3b53c" />
          <path d="M0 1h30M0 5h30M0 9h30M0 13h30M0 17h30" stroke="#1f1d1c" strokeWidth="2" />
          <path d="M-1 0C11 1.6 23 9.6 28.6 21" stroke="#3f8f4c" strokeWidth="2.8" fill="none" />
          {[[8, 0.6], [14.4, 3], [20, 6.8], [24.6, 11.4], [28, 16.6]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.7" fill="#3f8f4c" />)}
        </>
      )}
    </svg>
  );
}
