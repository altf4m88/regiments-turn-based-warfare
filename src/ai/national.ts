import { NATIONS, nationOf } from '../game/engine';
import { GameState, UnitType } from '../game/types';
import { Arm, UNITS, unitTypesFor } from '../game/units';

/** The common regiment whose rules a national one follows, as the field manual words them. */
const FIGHTS_AS: Record<Arm, string> = {
  line: 'line infantry', assault: 'see below', light: 'light infantry', shock: 'hussars', mounted: 'chasseurs', gun: 'cannon', rocket: 'cannon, without palisades',
};

/**
 * What the field manual says of each national regiment: how it differs from the regiment it
 * fights as, with figures, and how to use it or meet it.
 */
const MANUAL: Partial<Record<UnitType, string>> = {
  marines: 'enter a river for 1 MP instead of 3 and take no −20% there, so a river is an open road for them and an obstacle for everyone else. March them along it to come out on the enemy\'s flank, or hold a ford where any other attacker is at a disadvantage. Against them, watch the river on your side of the field.',
  rockets: 'fires salvoes that do anything from nothing to 2.5 times their normal damage: against line infantry in the open one averages about 65 and does between 0 and about 130. Fire it every turn and never build a plan on one salvo. It outranges everything but cannon; horse that reaches it destroys it.',
  lancers: 'deal their full damage to squares: about 125 to line infantry from the front or in a square, and about 250 in the flank. A square is no protection from them, but it still answers with its full fire, about 165 of their 400 men from a fresh one, so ride at squares that are already battered. If you face them, cover your flanks with other regiments and shoot them on the way in.',
  young_guard: 'fires in any direction, and charges with the bayonet at distance 1 as line infantry do, also in any direction and without turning first. It cannot form a square and exerts no Zone of Control. It is not line infantry: skirmishers that attack it take its return fire, and hussars deal +50% in its flank rather than ×2. With 4 MP it can reach a flank and strike the same turn.',
  landwehr: 'fires weakly, about 90 to a line regiment at range 2 against line infantry\'s 160, but its bayonet charge deals about 160 from the front and 240 in the flank. Shoot it down at range 2 or more; do not let it come adjacent unharmed.',
  volunteer_jaeger: 'make their neighbors fight better: line infantry and Landwehr of the same army on any of the 8 tiles around them deal 15% more damage, when attacking and when fighting back. Several beside the same regiment count once.',
  cossacks: 'strike more lightly than hussars: a charge deals about 75 to line infantry from the front and 155 in the flank. Called up as reinforcements they may arrive beside the Command Center like everyone else, or on any empty tile of the map\'s left or right edge (x 0 or 19) that is not a river or hills, is more than 3 tiles from every enemy regiment and lies outside the enemy\'s 4 home rows: `spawn cossacks <x>:<y>`.',
  position_battery: 'fires canister at distance 1 and 2 for double damage, with no reduction at distance 1: about 70 to line infantry at long range and about 140 with canister, also when it fires back. With 1 MP it can do one thing a turn: move a tile (two along a road, never onto hills or into a river), turn, fire, entrench or build palisades. Keep line infantry on both sides of it.',
};

/**
 * Added to the field manual for every AI general: the regiments that only one of the two armies
 * in this battle can raise. Either side may call them up, whatever army it started with.
 */
export const nationalBriefing = (state: Pick<GameState, 'nations'>) => {
  const own = [1, 2].flatMap(player => {
    const nation = nationOf(state, player);
    return unitTypesFor(nation).filter(t => UNITS[t].nation).map(type => ({ player, type, army: NATIONS[nation].adjective }));
  });
  if (!own.length) return '';
  return `

## National regiments in this battle

Only one army can raise each of these. Where the manual names line infantry, light infantry, hussars, chasseurs or cannon, the rule also covers the regiments that fight as them, except where their entry below says otherwise; only hussars themselves have the ×2.5 bonus against light infantry.

| Type | Army | Example ID | Fights as | Men | MP | Range | \`spawn\` name | Supply | At once |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :--- | :---: | :---: |
${own.map(({ player, type, army }) => {
    const u = UNITS[type];
    return `| ${u.label} | ${army} | \`p${player}-${u.id}1\` | ${FIGHTS_AS[u.arm]} | ${u.men} | ${u.mp} | ${u.range} | \`${type}\` | ${u.cost} | ${u.limit ? `at most ${u.limit}` : 'any number'} |`;
  }).join('\n')}

${own.map(({ type, army }) => `- **${UNITS[type].label}** (${army}): ${MANUAL[type]}`).join('\n')}`;
};
