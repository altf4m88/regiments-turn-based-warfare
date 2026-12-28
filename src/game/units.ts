import { Nation, Tile, UnitType } from './types';

/**
 * How a kind of regiment fights, whatever army it belongs to. Most rules ask about the arm, so
 * a new kind of regiment mostly needs a row in `UNITS`.
 *
 * - `line`: infantry of the line of battle. It fires only ahead, charges with the bayonet,
 *   forms squares and walls off the enemy.
 * - `assault`: formed infantry that fires in any direction and charges, but cannot form a
 *   square or wall off the enemy.
 * - `light`: skirmishers on foot. A formed line cannot hit them back, but horse rides them down.
 * - `shock`: horse that charges home with cold steel.
 * - `mounted`: horse that fires from the saddle.
 * - `gun`: guns, which can stand behind palisades.
 * - `rocket`: artillery with no gun to protect.
 */
export type Arm = 'line' | 'assault' | 'light' | 'shock' | 'mounted' | 'gun' | 'rocket';

/** Where some regiments may arrive as reinforcements, besides beside their Command Center (see `ARRIVALS` in the engine). */
export type ArrivalPlace = 'edges';

export interface UnitSpec {
  arm: Arm;
  /** What its regiments' ids start with after the player: `l` for p1-l7. */
  id: string;
  /** What it is called in the panels and logs. */
  label: string;
  /** Short names for the list of a starting army: "1 gun", "2 guns". */
  brief: [one: string, many: string];
  /** What else the `spawn` command understands, in lower case with `_` between words. */
  aliases: string[];
  /** The one army that may raise it; every army may if none is named. */
  nation?: Nation;
  /** Supply to call one up. */
  cost: number;
  /** How many an army may have in the field at once; any number if not given. */
  limit?: number;
  men: number;
  attack: number;
  defense: number;
  mp: number;
  range: number;
  /** How many times its usual damage it does to regiments of an arm. */
  against?: Partial<Record<Arm, number>>;
  /** Its strength hand to hand, at distance 1, where that differs from `attack`. */
  melee?: number;
  /** What its men close with, for the logs; the bayonet if not given. */
  steel?: string;
  /** Throws hand grenades as it charges, before the lines meet. */
  grenades?: boolean;
  /** A square gives no protection from it. */
  breaksSquares?: boolean;
  /** Fires canister at anything this close, for this many times its damage. Other artillery is poor at arm's length. */
  canister?: { range: number; bonus: number };
  /** Its shot flies where it pleases: each does anything from nothing to this many times its normal damage. */
  spread?: number;
  /** Ground it knows better than others do: what a tile costs it to enter, and the cover it finds there. */
  ground?: Partial<Record<Tile['terrain'], { mp?: number; cover?: number }>>;
  /** Where else than beside its Command Center it may arrive. */
  arrives?: ArrivalPlace;
  /** A colour of its own for its standard. */
  standard?: string;
  /** What sets a special regiment apart: a few words, and the rule. */
  trait?: { label: string; detail: string };
}

/**
 * Every kind of regiment, in the order the panels list them. Reinforcements are deliberately
 * dear, so generals fight with the army they have: on +50 base income a side can afford a new
 * line regiment about every six turns.
 */
export const UNITS: Record<UnitType, UnitSpec> = {
  line_infantry: {
    arm: 'line', id: 'l', label: 'line infantry', brief: ['line', 'line'], aliases: ['line'],
    cost: 300, men: 1000, attack: 0.18, defense: 0.12, mp: 3, range: 2,
  },
  grenadiers: {
    arm: 'line', id: 'g', label: 'grenadiers', brief: ['grenadier', 'grenadiers'], aliases: ['grenadier', 'guard', 'guards'],
    cost: 750, limit: 3, men: 800, attack: 0.24, defense: 0.2, mp: 3, range: 2, grenades: true,
    trait: { label: 'Grenades at close quarters', detail: 'Grenadiers attacking an adjacent enemy throw grenades and charge. No cover protects against them, and only the survivors fight back.' },
  },
  light_infantry: {
    arm: 'light', id: 'li', label: 'light infantry', brief: ['light', 'light'], aliases: ['light'],
    cost: 360, men: 600, attack: 0.14, defense: 0.06, mp: 4, range: 3,
  },
  cannon: {
    arm: 'gun', id: 'c', label: 'cannon', brief: ['gun', 'guns'], aliases: ['cannons', 'artillery'],
    cost: 600, men: 150, attack: 0.35, defense: 0.02, mp: 2, range: 8,
  },
  hussars: {
    arm: 'shock', id: 'h', label: 'hussars', brief: ['hussar', 'hussars'], aliases: ['hussar'],
    cost: 450, men: 400, attack: 0.35, defense: 0.05, mp: 6, range: 1, against: { light: 2.5 },
  },
  chasseurs: {
    arm: 'mounted', id: 'ch', label: 'chasseurs', brief: ['chasseur', 'chasseurs'], aliases: ['chasseur'],
    cost: 540, men: 400, attack: 0.12, defense: 0.05, mp: 6, range: 3, against: { light: 1.5 },
  },

  // France
  lancers: {
    arm: 'shock', id: 'la', label: 'Polish Lancers', brief: ['lancers', 'lancers'], aliases: ['lancer', 'polish_lancer', 'polish_lancers'], nation: 'french',
    cost: 600, limit: 2, men: 400, attack: 0.36, defense: 0.08, mp: 6, range: 1, standard: '#a02045', breaksSquares: true,
    trait: { label: 'Lances break squares', detail: 'A square gives no protection against Polish Lancers, but it still answers with its full fire.' },
  },
  young_guard: {
    arm: 'assault', id: 'yg', label: 'Young Guard', brief: ['Young Guard', 'Young Guard'], aliases: ['young_guards'], nation: 'french',
    cost: 480, limit: 3, men: 700, attack: 0.18, defense: 0.1, mp: 4, range: 2,
    trait: { label: 'Fires any way, and charges', detail: 'The Young Guard fires in any direction and charges adjacent enemies with the bayonet. It cannot form a square or block gaps in a line.' },
  },

  // Britain
  marines: {
    arm: 'line', id: 'm', label: 'Royal Marines', brief: ['marines', 'marines'], aliases: ['marine', 'royal_marine', 'royal_marines'], nation: 'british',
    cost: 360, limit: 2, men: 900, attack: 0.18, defense: 0.12, mp: 3, range: 2, standard: '#2b4a9a', ground: { river: { mp: 1, cover: 0 } },
    trait: { label: 'At home in rivers', detail: 'Royal Marines cross rivers for 1 MP a tile and fight in them without a penalty.' },
  },
  rockets: {
    arm: 'rocket', id: 'r', label: 'Rocket Troop', brief: ['rocket troop', 'rocket troops'], aliases: ['rocket', 'rocket_troop'], nation: 'british',
    cost: 540, limit: 1, men: 150, attack: 0.4, defense: 0.02, mp: 4, range: 5, spread: 2.5,
    trait: { label: 'Wildly unreliable', detail: 'Every rocket salvo does anything from nothing to 2.5 times its normal damage.' },
  },

  // Prussia
  landwehr: {
    arm: 'line', id: 'lw', label: 'Landwehr', brief: ['Landwehr', 'Landwehr'], aliases: [], nation: 'prussian',
    cost: 240, men: 850, attack: 0.12, defense: 0.06, mp: 3, range: 2, melee: 0.18, steel: 'clubbed muskets',
    trait: { label: 'Clubbed muskets', detail: 'The Landwehr fires poorly, but hand to hand it strikes as hard as line infantry, man for man.' },
  },
  volunteer_jaeger: {
    arm: 'light', id: 'vj', label: 'Volunteer Jäger', brief: ['Volunteer Jäger', 'Volunteer Jäger'], nation: 'prussian',
    aliases: ['volunteer_jaegers', 'volunteer_jager', 'volunteer_jagers', 'volunteer', 'volunteers', 'jaeger', 'jaegers', 'jager', 'jagers'],
    cost: 390, limit: 2, men: 500, attack: 0.17, defense: 0.06, mp: 4, range: 3,
    trait: { label: 'Hearten their neighbours', detail: 'Line infantry and Landwehr standing next to Volunteer Jäger deal 15% more damage.' },
  },

  // Russia
  cossacks: {
    arm: 'shock', id: 'co', label: 'Don Cossacks', brief: ['Cossacks', 'Cossacks'], aliases: ['cossack', 'don_cossack', 'don_cossacks'], nation: 'russian',
    cost: 330, limit: 4, men: 400, attack: 0.22, defense: 0.03, mp: 7, range: 1, standard: '#33508f', arrives: 'edges',
    trait: { label: 'Arrive from the flanks', detail: 'Don Cossacks choose where they arrive as reinforcements. They charge like hussars, but strike more lightly.' },
  },
  position_battery: {
    arm: 'gun', id: 'pb', label: 'Position Battery', brief: ['position battery', 'position batteries'], aliases: ['position_batteries', 'battery', 'unicorn', 'unicorns'], nation: 'russian',
    cost: 750, limit: 2, men: 240, attack: 0.33, defense: 0.04, mp: 1, range: 8, canister: { range: 2, bonus: 2 },
    trait: { label: 'Canister up close', detail: 'A Position Battery deals double damage at 1 or 2 tiles, but it has only 1 MP: it can move, turn or fire, not two of them.' },
  },
};

export const UNIT_TYPES = Object.keys(UNITS) as UnitType[];

type Kind = { type: UnitType };
const is = (...arms: Arm[]) => (r: Kind) => arms.includes(UNITS[r.type].arm);

/** Infantry of the line of battle: it fires only ahead, charges, forms squares and walls off the enemy. */
export const isHeavyInfantry = is('line');

/** Skirmishers on foot: a formed line cannot hit them back, but horse rides them down. */
export const isLightInfantry = is('light');

/** Any regiment that fights on foot with a musket or rifle. */
export const isInfantry = is('line', 'assault', 'light');

/** Infantry that closes with the bayonet when it attacks an adjacent enemy. */
export const charges = is('line', 'assault');

/** Any regiment of horse: it can ride through a gap in a line, and a square is formed against it. */
export const isCavalry = is('shock', 'mounted');

/** Horse that charges home with cold steel: devastating on a line's flank, and hard to hit on the way in. */
export const isShockCavalry = is('shock');

/** Regiments of guns, which can stand behind palisades. */
export const isGuns = is('gun');

/** Guns and rockets: poor against earthworks, deadly to a packed square. */
export const isArtillery = is('gun', 'rocket');

/** Whether an army may raise this kind of regiment. */
export const mayField = (nation: Nation, type: UnitType) => (UNITS[type].nation ?? nation) === nation;

/** The kinds of regiment an army may raise, in the order the panels list them. */
export const unitTypesFor = (nation: Nation) => UNIT_TYPES.filter(t => mayField(nation, t));

/**
 * The kind of regiment a `spawn` command names, or null. Where two armies' regiments go by the
 * same short name, `nation` decides: an army's own comes first.
 */
export const parseUnitType = (input: string, nation?: Nation): UnitType | null => {
  const t = input.trim().toLowerCase().replace(/ä/g, 'ae').replace(/[\s-]+/g, '_');
  const named = UNIT_TYPES.filter(k => k === t || UNITS[k].aliases.includes(t));
  return named.find(k => nation && mayField(nation, k)) ?? named[0] ?? null;
};
