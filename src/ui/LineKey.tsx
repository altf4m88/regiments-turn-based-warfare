import { FC } from 'react';
import { Nation } from '../game/types';
import { TEAM } from './teamColors';

/** The strokes that draw a line in an army's colour on white: light colours lie on a darker, wider one. */
export const lineStrokes = (nation: Nation, width: number) => {
  const { hex, onPale } = TEAM[nation];
  return hex === onPale ? [{ stroke: hex, strokeWidth: width }] : [{ stroke: onPale, strokeWidth: width + 1.6 }, { stroke: hex, strokeWidth: width - 0.4 }];
};

/** A short line in an army's colour beside its name, as in the strength chart, so identity never rests on colour alone. */
export function LineKey({ nation, width = 14, className = 'shrink-0' }: { nation: Nation; width?: number; className?: string }) {
  return (
    <svg width={width} height="5" aria-hidden className={className}>
      {lineStrokes(nation, 2.5).map(s => <line key={s.stroke} x1="2" y1="2.5" x2={width - 2} y2="2.5" strokeLinecap="round" {...s} />)}
    </svg>
  );
}

/** A marker on such a line, ringed in white: a light colour also gets a rim of its darker shade. */
export const LineDot: FC<{ nation: Nation; x: number; y: number }> = ({ nation, x, y }) => {
  const { hex, onPale } = TEAM[nation];
  return (
    <>
      <circle cx={x} cy={y} r="5" fill="#ffffff" />
      <circle cx={x} cy={y} r="3" fill={hex} {...(hex !== onPale && { stroke: onPale, strokeWidth: 1.4 })} />
    </>
  );
};
