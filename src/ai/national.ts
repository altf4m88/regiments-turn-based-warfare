import { NATIONS, nationOf } from '../game/engine';
import { GameState, UnitType } from '../game/types';
import { Arm, UNITS, unitTypesFor } from '../game/units';

/** The common regiment whose rules a national one follows, as the field manual words them. */
const FIGHTS_AS: Record<Arm, string> = {
  line: 'line infantry', assault: 'see below', light: 'light infantry', shock: 'hussars', mounted: 'chasseurs', gun: 'cannon', rocket: 'cannon, without palisades', boat: 'cannon on the river, see below',
};

/**
 * What the field manual says of each national regiment: how it differs from the regiment it
 * fights as, with figures, and how to use it or meet it.
 */
const MANUAL: Record<Exclude<UnitType, 'line_infantry' | 'grenadiers' | 'light_infantry' | 'cannon' | 'hussars' | 'chasseurs'>, string> = {
  marines: 'enter a river for 1 MP instead of 3 and take no −20% there, so a river is an open road for them and an obstacle for everyone else. March them along it to come out on the enemy\'s flank, or hold a ford where any other attacker is at a disadvantage. Against them, watch the river on your side of the field.',
  rockets: 'fires salvoes that do anything from nothing to 2.5 times their normal damage: against line infantry in the open one averages about 65 and does between 0 and about 130. Fire it every turn and never build a plan on one salvo. It outranges everything but cannon; horse that reaches it destroys it.',
  lancers: 'deal their full damage to squares: about 125 to line infantry from the front or in a square, and about 250 in the flank. A square is no protection from them, but it still answers with its full fire, about 165 of their 400 men from a fresh one, so ride at squares that are already battered. If you face them, cover your flanks with other regiments and shoot them on the way in.',
  young_guard: 'fires in any direction, and charges with the bayonet at distance 1 as line infantry do, also in any direction and without turning first. It cannot form a square and exerts no Zone of Control. It is not line infantry: skirmishers that attack it take its return fire, and hussars deal +50% in its flank rather than ×2. With 4 MP it can reach a flank and strike the same turn.',
  landwehr: 'fires weakly, about 90 to a line regiment at range 2 against line infantry\'s 160, but its bayonet charge deals about 160 from the front and 240 in the flank. Shoot it down at range 2 or more; do not let it come adjacent unharmed.',
  volunteer_jaeger: 'make their neighbors fight better: line infantry and Landwehr of the same army on any of the 8 tiles around them deal 15% more damage, when attacking and when fighting back. Several beside the same regiment count once.',
  cossacks: 'strike more lightly than hussars: a charge deals about 75 to line infantry from the front and 155 in the flank. Called up as reinforcements they may arrive beside the Command Center like everyone else, or on any empty tile of the map\'s left or right edge (x 0 or 19) that is not a river or hills, is more than 3 tiles from every enemy regiment and lies outside the enemy\'s 4 home rows: `spawn cossacks <x>:<y>`.',
  position_battery: 'fires canister at distance 1 and 2 for double damage, with no reduction at distance 1: about 70 to line infantry at long range and about 140 with canister, also when it fires back. With 1 MP it can do one thing a turn: move a tile (two along a road, never onto hills or into a river), turn, fire, entrench or build palisades. Keep line infantry on both sides of it.',
  grenzer: 'march 4 tiles a turn. When they are entrenched, their earthworks protect them from a bayonet charge too: a line regiment that charges them there deals about 65, not 190. Dig them in on the ground you mean to keep, beside the Capture Point or across a road, and let him come. Against them, use grenadiers, whose grenades still deal about 345, or fire on them from a flank; do not charge them with anyone else.',
  cavalry_battery: 'moves 4 tiles a turn, because its gunners ride astride the gun. An enemy on the next tile, charging or firing, does it only half damage: hussars kill about 65 of its 150 men and a line regiment\'s charge about 105, where any other gun would be lost. So it can go wherever a gun is wanted, fire, and get away the next turn. Against it, fire from 2 tiles or more, or attack with two regiments at once.',
  krakusi: 'deal 60% more damage to cavalry, when they attack and when they fight back: about 150 to hussars or chasseurs. Everyone else they strike lightly, a line regiment for about 90 from the front and 175 in the flank. With 7 MP they catch any horse in the field: ride it down first, then turn on guns and flanks. Against them, do not send cavalry; a volley or a square stops them.',
  cuirassiers: 'take only half damage from cannon, rockets and all other artillery: about 22 from a gun that would kill about 50 hussars. They strike a little harder than hussars (about 135 to a line regiment from the front and 265 in the flank) and are harder to hurt, but have 5 MP, and there is only one such regiment. Use it where his guns cover the field. Against it, use musketry and squares, not guns.',
  garrochistas: 'may attack twice in a turn, the same enemy or two different ones, for 1 MP each time: about 115 a charge to a line regiment from the front and 235 in the flank. But they take the full return fire, where hussars take 40%: about 175 of their 380 men from a fresh line regiment in front of them. Send them at flanks, where nobody fires back, at skirmishers and at guns. Against them, keep your front to them.',
  guerrilleros: 'fight as light infantry, only weaker. But every enemy supply node or Command Center within 4 tiles of them pays its supply to you and not to its owner, at the start of his turn: 25 for a node, 50 for the Command Center, and once only, however many of them are near. Keep them in woods or a village near his nodes, not in the battle line. Against them, send hussars (×2.5).',
  dragoons: 'deal 50% more damage to cannon, rockets and every other battery: about 205, enough to destroy a fresh cannon regiment in one charge. A battery they destroy is captured, and pays you 300 supply at once, the price of a line regiment. Palisades still protect guns from them. Everyone else they charge like hussars. Against them, palisade your guns or keep infantry all round them.',
  mountain_riflemen: 'shoot 4 tiles, not 3, when they stand on a hill, where they also have +30% defense, and they return fire that far. At 4 tiles nothing but artillery can answer them. Put them on hills that overlook the center or his line. Against them, shell the hill, hold it yourself, or send hussars (×2.5).',
  garde_du_corps: 'deal their full damage to an entrenched regiment, about 125 to a dug-in line where hussars deal about 40, and take no more return fire than hussars. Palisades still protect a battery from them. There is only one such regiment: use it to break whatever he has dug in round the center. Against it, do not rely on earthworks; a square stops it, and so do volleys on the way in.',
  zastrow_cuirassiers: 'take prisoners: infantry that their charge leaves with less than a third of its full strength lays down its arms, and all of it is lost. That is any line regiment with about 465 men or fewer when they charge it from the front, or 600 or fewer in the flank. So wear a regiment down with fire first, then send them in, last of all. They have 5 MP, and there is only one such regiment. Against them, pull weakened infantry back out of reach.',
  finnish_infantry: 'strikes like twice the men it has left, up to its full 1000. So its losses do not weaken it until half are gone: with 500 men it still deals about 165 at range 2 and 200 with the bayonet to a line regiment. Leave it in the fight when others would have to fall back. Against it, do not stop halfway: concentrate on one regiment until it is destroyed.',
  horse_battery: 'does double damage to cannon, rockets, gunboats and every other battery: one shot kills about 110 of a cannon regiment\'s 150 men. It moves 4 tiles a turn. Bring it within 8 tiles of his guns and silence them first, then shell his line. Against it, fire on it before it fires on your guns, or ride at it with cavalry.',
  lusitanian_legion: 'marches 4 tiles a turn. It exerts its Zone of Control over a gap of two tiles between itself and another line regiment in the same row or column, where others close one. Line, Legion, line, each three tiles from the next, therefore wall off seven tiles. Use it to stretch your line. Against it, go round, break one of the regiments, or ride through with cavalry at the usual loss of 15%.',
  ordenanca: 'fires in any direction and charges with pikes at distance 1, but it cannot form a square and exerts no Zone of Control. When it attacks from a forest or a hill, nobody hits back, whoever is attacked and from whatever distance. It is weak (about 90 to a line regiment at range 2 and 110 with the pike) but cheap, and there may be any number of them. Keep it in cover beside his way to the center and attack every turn. Against it, stay more than 2 tiles from the woods or shell them, and catch it in the open, where it has almost no defense.',
  gunboats: 'are heavy guns afloat, with range 8 in any direction. They move only on river tiles (`~`), 1 MP a tile and diagonally too, and pass under a bridge for 2 MP without stopping there. Hussars and other horse that charges cannot attack them at all, and infantry on the next tile fires at them and does not charge. The river costs them no defense. They take no ground: they can never enter a supply node, the Capture Point or a Command Center, and they cannot dig in. Called up as reinforcements they arrive on any empty river tile in their own half of the map that is more than 3 tiles from every enemy regiment, not beside the Command Center: `spawn gunboats <x>:<y>`. Against them, use cannon, light infantry and chasseurs, put a regiment on a river tile to bar their way, or keep away from the river.',
  ski_battalion: 'marches 5 tiles a turn and enters hills and rivers for 1 MP a tile, so no ground slows it. Send it straight across the river or over the hills onto his flank and his supply nodes, where nobody on foot can keep up. In a river it still has −20% defense, so do not stop there. Against it, send hussars (×2.5).',
  real_africano: 'gives an enemy no shelter on a hill, in a village, on a supply node or in the Command Center: there it still deals about 160 to a line regiment at range 2 and 190 with the bayonet, where other line infantry deals between a third and two thirds of that. Woods and earthworks protect as usual. Send it against whatever he holds on high ground or behind walls. Against it, stand in woods, or dig in.',
  guards_of_honour: 'cannot be taken in the flank, and neither can any regiment of their army on the 8 tiles around them: an attack from the side or the rear deals no bonus, and whoever is charged there fights back in full. Keep them one step behind the line, where they cover the most neighbors, and charge from there like hussars. Against them, shoot or ride down the Guards first and turn the flank afterwards.',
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

${own.map(({ type, army }) => `- **${UNITS[type].label}** (${army}): ${MANUAL[type as keyof typeof MANUAL]}`).join('\n')}`;
};
