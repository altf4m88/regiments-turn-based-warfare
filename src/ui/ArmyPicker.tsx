import { DOCTRINES, armyOf, doctrineMen, doctrineSummary, doctrinesFor } from '../game/engine';
import { ArmyDoctrine, Nation } from '../game/types';
import { TEAM } from './teamColors';

const ORDER: ArmyDoctrine[] = ['balanced', 'national', 'guard', 'cavalry', 'light', 'artillery'];

/** The starting armies one side may choose from, with the chosen one's order of battle. */
export function ArmyPicker({ nation, player, value, onChange }: {
  nation: Nation;
  player: number;
  value: ArmyDoctrine;
  onChange: (doctrine: ArmyDoctrine) => void;
}) {
  return (
    <div className="px-2 pb-2 space-y-1.5">
      <div role="radiogroup" aria-label={`Player ${player}'s order of battle`} className="grid grid-cols-2 gap-1">
        {ORDER.filter(d => doctrinesFor(nation).includes(d)).map(d => (
          <button
            key={d}
            role="radio"
            aria-checked={value === d}
            onClick={() => onChange(d)}
            title={armyOf(d, nation).blurb}
            className={'px-2 py-1.5 border text-left transition-colors ' + (value === d ? TEAM[nation].pick : 'border-[#141414]/15 hover:border-[#141414]/60')}
          >
            <span className="block text-[11px] font-bold uppercase tracking-tight leading-tight">{DOCTRINES[d].name}</span>
            <span className="block text-[9px] font-mono opacity-60 leading-tight">
              <span className="whitespace-nowrap">{armyOf(d, nation).deploy.length} regiments</span> · <span className="whitespace-nowrap">{doctrineMen(d, nation).toLocaleString('en-GB')} men</span>
            </span>
          </button>
        ))}
      </div>
      <p className="text-[10px] font-mono leading-snug">
        <span className="opacity-80">{doctrineSummary(value, nation)}</span>
        <span className="block opacity-50">{armyOf(value, nation).blurb}.</span>
      </p>
    </div>
  );
}
