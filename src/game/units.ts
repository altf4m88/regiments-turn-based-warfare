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
 * - `boat`: guns afloat. They keep to the river, where nobody can come to blows with them.
 */
export type Arm = 'line' | 'assault' | 'light' | 'shock' | 'mounted' | 'gun' | 'rocket' | 'boat';

/** Where some regiments may arrive as reinforcements, besides beside their Command Center (see `ARRIVALS` in the engine). */
export type ArrivalPlace = 'edges' | 'river';

/** What a regiment makes of a kind of ground that others do not. */
export interface OwnGround {
  /** What a tile costs it to enter, and the cover it finds there. */
  mp?: number;
  cover?: number;
  /** How many tiles farther it shoots from there. */
  range?: number;
  /** It strikes from hiding there, so nobody it attacks can hit back. */
  ambush?: boolean;
}

export interface UnitSpec {
  arm: Arm;
  /** What its regiments' ids start with after the player: `l` for p1-l7. */
  id: string;
  /** What it is called in the panels and logs. */
  label: string;
  /** Short names for the list of a starting army: "1 gun", "2 guns". */
  brief: [one: string, many: string];
  /** What the `spawn` command understands besides its type, its label and its short names, in lower case. */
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
  /** Ground it knows better than others do. */
  ground?: Partial<Record<Tile['terrain'], OwnGround>>;
  /** Its own earthworks hold when an enemy closes with the bayonet, as well as under fire. */
  holdsWorks?: boolean;
  /** An entrenched enemy's earthworks give no protection from it. */
  stormsWorks?: boolean;
  /** No height or wall protects an enemy from it: of all ground, only woods do. */
  scalesHeights?: boolean;
  /** The share it takes of the damage done by anyone on the next tile, or by artillery. */
  fromAdjacent?: number;
  fromArtillery?: number;
  /** How many times it may attack in a turn, where that is more than once. */
  attacks?: number;
  /** Charging horse that takes the enemy's full return fire, where others take 40% of it. */
  headlong?: boolean;
  /** Its blows do not weaken until this share of its men is gone. */
  steadfast?: number;
  /** Foot that its attack leaves with less than this share of its full strength lays down its arms. */
  takesPrisoners?: number;
  /** The supply it earns by destroying a battery. */
  gunPrize?: number;
  /** Enemy Command Centers and supply nodes this close pay their supply to its own side instead. */
  raids?: number;
  /** The widest gap, in tiles, that it and another line regiment wall off between them; one tile if not given. */
  walls?: number;
  /** It and any regiment of its army beside it cannot be taken in the flank. */
  escorts?: boolean;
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

  // Austria
  grenzer: {
    arm: 'line', id: 'gr', label: 'Grenzer', brief: ['Grenzer', 'Grenzer'], aliases: ['grenz', 'grenz infantry', 'border infantry'], nation: 'austrian',
    cost: 360, limit: 4, men: 850, attack: 0.17, defense: 0.1, mp: 4, range: 2, holdsWorks: true,
    trait: { label: 'Hold their works', detail: 'Earthworks protect entrenched Grenzer from a bayonet charge as well as from fire. Only grenades reach them there.' },
  },
  cavalry_battery: {
    arm: 'gun', id: 'cb', label: 'Cavalry Battery', brief: ['cavalry battery', 'cavalry batteries'], aliases: ['wurst', 'battery'], nation: 'austrian',
    cost: 690, limit: 2, men: 150, attack: 0.33, defense: 0.03, mp: 4, range: 8, fromAdjacent: 0.5,
    trait: { label: 'Mounted in ten seconds', detail: 'The gunners ride astride the gun. An enemy on the next tile does a Cavalry Battery only half damage, whether he attacks it or hits back.' },
  },

  // Poland
  krakusi: {
    arm: 'shock', id: 'kr', label: 'Krakusi', brief: ['Krakusi', 'Krakusi'], aliases: ['krakus', 'cracus'], nation: 'polish',
    cost: 420, limit: 3, men: 400, attack: 0.25, defense: 0.05, mp: 7, range: 1, standard: '#a02045', against: { shock: 1.6, mounted: 1.6 },
    trait: { label: 'Cossack hunters', detail: 'Krakusi deal 60% more damage to cavalry, also when they strike back. They charge everyone else more lightly than hussars do.' },
  },
  cuirassiers: {
    arm: 'shock', id: 'cu', label: '14th Cuirassiers', brief: ['cuirassier', 'cuirassiers'], aliases: ['polish cuirassiers'], nation: 'polish',
    cost: 690, limit: 1, men: 380, attack: 0.4, defense: 0.15, mp: 5, range: 1, standard: '#b8282c', fromArtillery: 0.5,
    trait: { label: 'Stand under the guns', detail: 'Cannon and all other artillery do the 14th Cuirassiers only half damage.' },
  },

  // Spain
  garrochistas: {
    arm: 'shock', id: 'ga', label: 'Garrochistas', brief: ['Garrochistas', 'Garrochistas'], aliases: ['garrochista', 'lanceros'], nation: 'spanish',
    cost: 480, limit: 2, men: 380, attack: 0.35, defense: 0.03, mp: 6, range: 1, standard: '#8a5a2b', attacks: 2, headlong: true,
    trait: { label: 'Charge twice', detail: 'Garrochistas may attack twice in a turn, but they take the enemy\'s full return fire, where hussars take 40% of it.' },
  },
  guerrilleros: {
    arm: 'light', id: 'gu', label: 'Guerrilleros', brief: ['Guerrilleros', 'Guerrilleros'], aliases: ['guerrillero', 'guerrillas', 'guerrilla', 'partida'], nation: 'spanish',
    cost: 330, limit: 3, men: 500, attack: 0.14, defense: 0.05, mp: 4, range: 3, raids: 4,
    trait: { label: 'Take his convoys', detail: 'While Guerrilleros stand within 4 tiles of an enemy supply node or Command Center, its supply is paid to you and not to the enemy.' },
  },

  // Bavaria
  dragoons: {
    arm: 'shock', id: 'dr', label: 'Bavarian Dragoons', brief: ['dragoon', 'dragoons'], aliases: ['taxis', 'minucci'], nation: 'bavarian',
    cost: 510, limit: 2, men: 400, attack: 0.35, defense: 0.08, mp: 6, range: 1, against: { gun: 1.5, rocket: 1.5 }, gunPrize: 300,
    trait: { label: 'Take the guns', detail: 'Bavarian Dragoons deal 50% more damage to guns and rockets, and a battery they destroy is captured for 300 supply.' },
  },
  mountain_riflemen: {
    arm: 'light', id: 'mr', label: 'Mountain Riflemen', brief: ['Mountain Riflemen', 'Mountain Riflemen'], aliases: ['mountain rifles', 'riflemen', 'gebirgsschützen'], nation: 'bavarian',
    cost: 390, limit: 2, men: 500, attack: 0.16, defense: 0.06, mp: 4, range: 3, ground: { mountain: { range: 1 } },
    trait: { label: 'Deadly from a height', detail: 'From a hill, Mountain Riflemen shoot 4 tiles instead of 3.' },
  },

  // Saxony
  garde_du_corps: {
    arm: 'shock', id: 'gc', label: 'Garde du Corps', brief: ['Garde du Corps', 'Garde du Corps'], aliases: ['gardes du corps', 'life guard', 'life guards'], nation: 'saxon',
    cost: 600, limit: 1, men: 400, attack: 0.36, defense: 0.1, mp: 6, range: 1, standard: '#dcb23c', stormsWorks: true,
    trait: { label: 'Ride over earthworks', detail: 'Earthworks give an entrenched enemy no protection from the Garde du Corps. Palisades still protect a battery.' },
  },
  zastrow_cuirassiers: {
    arm: 'shock', id: 'zc', label: 'Zastrow Cuirassiers', brief: ['cuirassier', 'cuirassiers'], aliases: ['zastrow'], nation: 'saxon',
    cost: 660, limit: 1, men: 400, attack: 0.38, defense: 0.12, mp: 5, range: 1, standard: '#dcb23c', takesPrisoners: 1 / 3,
    trait: { label: 'Take prisoners', detail: 'Infantry that a charge of the Zastrow Cuirassiers leaves with less than a third of its full strength lays down its arms, all of it.' },
  },

  // Sweden
  finnish_infantry: {
    arm: 'line', id: 'fi', label: 'Finnish Infantry', brief: ['Finnish', 'Finnish'], aliases: ['finns', 'finn', 'björneborg'], nation: 'swedish',
    cost: 390, limit: 3, men: 1000, attack: 0.19, defense: 0.14, mp: 3, range: 2, steadfast: 0.5,
    trait: { label: 'Fight on', detail: 'Losses do not weaken the blows of Finnish Infantry until half its men are gone.' },
  },
  horse_battery: {
    arm: 'gun', id: 'hb', label: 'Wendes Horse Battery', brief: ['horse battery', 'horse batteries'], aliases: ['horse artillery', 'wendes', 'battery'], nation: 'swedish',
    cost: 660, limit: 2, men: 150, attack: 0.37, defense: 0.03, mp: 4, range: 8, against: { gun: 2, rocket: 2, boat: 2 },
    trait: { label: 'Silence the guns', detail: 'A Wendes Horse Battery does double damage to guns, rockets and gunboats, and keeps up with light infantry.' },
  },

  // Portugal
  lusitanian_legion: {
    arm: 'line', id: 'll', label: 'Lusitanian Legion', brief: ['Legion', 'Legion'], aliases: ['loyal lusitanian legion', 'lusitanian'], nation: 'portuguese',
    cost: 390, limit: 3, men: 850, attack: 0.18, defense: 0.12, mp: 4, range: 2, walls: 2,
    trait: { label: 'Hold a wide front', detail: 'Between the Lusitanian Legion and another line regiment in the same row or column, a gap of two tiles is closed to the enemy, where others close one.' },
  },
  ordenanca: {
    arm: 'assault', id: 'or', label: 'Ordenança', brief: ['Ordenança', 'Ordenança'], aliases: ['ordenanças', 'levy', 'militia'], nation: 'portuguese',
    cost: 210, men: 800, attack: 0.13, defense: 0.02, mp: 3, range: 2, steel: 'pikes', ground: { forest: { ambush: true }, mountain: { ambush: true } },
    trait: { label: 'Ambush', detail: 'When the Ordenança attacks from woods or a hill, nobody hits back. In the open it is the weakest infantry in the field, and it cannot form a square.' },
  },

  // Denmark-Norway
  gunboats: {
    arm: 'boat', id: 'gb', label: 'Gunboats', brief: ['gunboats', 'gunboats'], aliases: ['gunboat', 'boat', 'boats'], nation: 'danish',
    cost: 630, limit: 2, men: 160, attack: 0.35, defense: 0.1, mp: 4, range: 8, ground: { river: { mp: 1, cover: 0 } }, arrives: 'river',
    trait: { label: 'Out of reach', detail: 'Gunboats move only along the river, 1 MP a tile and under its bridges. Cavalry cannot charge them, and infantry can only fire at them.' },
  },
  ski_battalion: {
    arm: 'light', id: 'sk', label: 'Ski Battalion', brief: ['Ski Battalion', 'Ski Battalions'], aliases: ['ski', 'skis', 'skiers', 'ski troops', 'skiløbere'], nation: 'danish',
    cost: 420, limit: 2, men: 500, attack: 0.15, defense: 0.06, mp: 5, range: 3, ground: { mountain: { mp: 1 }, river: { mp: 1 } },
    trait: { label: 'No ground slows them', detail: 'A Ski Battalion crosses hills and rivers for 1 MP a tile, like an open field.' },
  },

  // Naples
  real_africano: {
    arm: 'line', id: 'ra', label: 'Real Africano', brief: ['Real Africano', 'Real Africano'], aliases: ['africano', 'royal african'], nation: 'neapolitan',
    cost: 360, limit: 2, men: 1000, attack: 0.18, defense: 0.12, mp: 3, range: 2, scalesHeights: true,
    trait: { label: 'Storm the heights', detail: 'Hills, villages, supply nodes and the Command Center give an enemy no cover from the Real Africano. Only woods do.' },
  },
  guards_of_honour: {
    arm: 'shock', id: 'gh', label: 'Guards of Honour', brief: ['Guards of Honour', 'Guards of Honour'], aliases: ['guard of honour', 'guards of honor', 'guard of honor', 'honour guard', 'honor guard'], nation: 'neapolitan',
    cost: 510, limit: 2, men: 400, attack: 0.34, defense: 0.07, mp: 6, range: 1, standard: '#a0244f', escorts: true,
    trait: { label: 'Close escort', detail: 'The Guards of Honour, and every regiment of yours on the 8 tiles around them, cannot be taken in the flank.' },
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

/** Guns, rockets and gunboats: poor against earthworks, deadly to a packed square. */
export const isArtillery = is('gun', 'rocket', 'boat');

/** Regiments on the river: they cannot leave it, and nobody can come to blows with them. */
export const isAfloat = is('boat');

/** What several such regiments are called: "Ski Battalions", "Cavalry Batteries". Most labels are plural already. */
export const severalOf = (type: UnitType) => UNITS[type].label.replace(/Battery$/, 'Batteries').replace(/(?:Battalion|Troop)$/, '$&s');

/** Whether an army may raise this kind of regiment. */
export const mayField = (nation: Nation, type: UnitType) => (UNITS[type].nation ?? nation) === nation;

/** The kinds of regiment an army may raise, in the order the panels list them. */
export const unitTypesFor = (nation: Nation) => UNIT_TYPES.filter(t => mayField(nation, t));

/**
 * The kind of regiment a `spawn` command names, or null. Where two armies' regiments go by the
 * same short name, `nation` decides: an army's own comes first.
 */
export const parseUnitType = (input: string, nation?: Nation): UnitType | null => {
  const t = asWord(input);
  const named = UNIT_TYPES.filter(k => [k, UNITS[k].label, ...UNITS[k].brief, ...UNITS[k].aliases].some(n => asWord(n) === t));
  return named.find(k => nation && mayField(nation, k)) ?? named[0] ?? null;
};
/** A name as it may be typed: any case, with spaces, hyphens or `_` between words, and with or without its accents (ä or ae alike). */
const asWord = (name: string) =>
  name.trim().toLowerCase().normalize('NFC').replace(/[äæ]/g, 'ae').replace(/[öø]/g, 'oe').replace(/ü/g, 'ue').normalize('NFD').replace(/\p{M}/gu, '').replace(/[\s-]+/g, '_');
