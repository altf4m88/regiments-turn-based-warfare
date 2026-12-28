import { Regiment, UnitType, Tile, GameAnimation, GameState, Facing, Nation, SideTally, TurnSnapshot, ArmyDoctrine } from './types';
import { DEFAULT_MODELS, DEFAULT_THINKING_LEVEL } from '../ai/models';
import { ArrivalPlace, UNITS, UNIT_TYPES, charges, isAfloat, isArtillery, isCavalry, isHeavyInfantry, isInfantry, isLightInfantry, isShockCavalry, mayField, severalOf } from './units';

const MAP_SIZE = 20;

/**
 * Bump whenever combat, economy or AI rules change, so the leaderboard only compares
 * battles fought under the same rules. 1: reinforcement prices ×3, bayonet charges,
 * flank cones, and the Human vs AI roll call. 2: grenadiers, and the Guard corps.
 * 3: the national regiments and corps, and typed attacks need a movement point.
 * 4: the Prussian and Russian national regiments and corps. 5: those of the other nine armies.
 */
export const RULES_VERSION = 5;

// -- Map codes -----------------------------------------------------------------

/** Letters and digits that cannot be misread for one another (no 0/O, 1/I/L). */
const SEED_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** A fresh six-character map code, such as "K7QM2X". */
export const randomSeed = () =>
  Array.from({ length: 6 }, () => SEED_ALPHABET[Math.floor(Math.random() * SEED_ALPHABET.length)]).join('');

/** A map code as typed: upper case, letters and digits only, at most 12 characters. Empty means none. */
export const normalizeSeed = (input: string) => input.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);

/** A deterministic random number generator (mulberry32) seeded from a map code. */
export const seededRandom = (seed: string) => {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const getOrdinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

/**
 * A short id for a new regiment in the same style as the starting ones (p1-l7),
 * never reusing one a destroyed regiment had.
 */
export const nextRegimentId = (state: Pick<GameState, 'regiments' | 'idCounters'>, owner: number, type: UnitType) => {
  const prefix = `p${owner}-${UNITS[type].id}`;
  const used = Math.max(
    state.idCounters?.[prefix] ?? 0,
    ...state.regiments.map(r => (r.id.startsWith(prefix) ? Number(r.id.slice(prefix.length)) || 0 : 0)),
  );
  return { id: `${prefix}${used + 1}`, idCounters: { ...state.idCounters, [prefix]: used + 1 } };
};

/** The armies in the order the start screen offers them; `people` is for sentences ("The Prussians march"). */
export const NATIONS: Record<Nation, { name: string; adjective: string; people: string }> = {
  british: { name: 'Britain', adjective: 'British', people: 'British' },
  french: { name: 'France', adjective: 'French', people: 'French' },
  prussian: { name: 'Prussia', adjective: 'Prussian', people: 'Prussians' },
  russian: { name: 'Russia', adjective: 'Russian', people: 'Russians' },
  austrian: { name: 'Austria', adjective: 'Austrian', people: 'Austrians' },
  polish: { name: 'the Duchy of Warsaw', adjective: 'Polish', people: 'Poles' },
  spanish: { name: 'Spain', adjective: 'Spanish', people: 'Spaniards' },
  bavarian: { name: 'Bavaria', adjective: 'Bavarian', people: 'Bavarians' },
  saxon: { name: 'Saxony', adjective: 'Saxon', people: 'Saxons' },
  swedish: { name: 'Sweden', adjective: 'Swedish', people: 'Swedes' },
  portuguese: { name: 'Portugal', adjective: 'Portuguese', people: 'Portuguese' },
  danish: { name: 'Denmark–Norway', adjective: 'Danish', people: 'Danes' },
  neapolitan: { name: 'Naples', adjective: 'Neapolitan', people: 'Neapolitans' },
};

export const NATION_LIST = Object.keys(NATIONS) as Nation[];

export const isNation = (v: unknown): v is Nation => typeof v === 'string' && (NATION_LIST as string[]).includes(v);

/** The British against the French, unless the players choose other armies on the start screen. */
export const DEFAULT_NATIONS: { [player: number]: Nation } = { 1: 'british', 2: 'french' };

/**
 * The two armies once a player has chosen one. They are always different, since colours, names and
 * settings go by army: choosing the one the other side has swaps the two.
 */
export const chooseNation = (nations: { [player: number]: Nation }, player: number, nation: Nation): { [player: number]: Nation } =>
  nations[3 - player] === nation ? { [player]: nation, [3 - player]: nations[player] } : { ...nations, [player]: nation };

export const nationOf = (state: Pick<GameState, 'nations'>, player: number): Nation =>
  state.nations?.[player] ?? DEFAULT_NATIONS[player] ?? 'british';

/** Famous commanders of each army of the period, offered as names for the generals. */
export const COMMANDERS: Record<Nation, string[]> = {
  british: [
    'General Wellington', 'General Picton', 'General Hill', 'General Uxbridge',
    'General Moore', 'General Graham', 'General Beresford', 'General Craufurd',
  ],
  french: [
    'Emperor Napoléon', 'Marshal Ney', 'Marshal Davout', 'Marshal Soult',
    'Marshal Murat', 'Marshal Lannes', 'Marshal Masséna', 'Marshal Grouchy',
  ],
  prussian: [
    'Marshal Blücher', 'General Gneisenau', 'General Scharnhorst', 'General Yorck',
    'General Bülow', 'General Kleist', 'General Zieten', 'General Clausewitz',
  ],
  russian: [
    'Marshal Kutuzov', 'General Barclay', 'General Bagration', 'General Yermolov',
    'General Raevsky', 'General Miloradovich', 'Ataman Platov', 'General Wittgenstein',
  ],
  austrian: [
    'Archduke Charles', 'Marshal Schwarzenberg', 'General Radetzky', 'General Hiller',
    'Prince Liechtenstein', 'Marshal Bellegarde', 'General Klenau', 'General Gyulai',
  ],
  polish: [
    'Prince Poniatowski', 'General Dąbrowski', 'General Zajączek', 'General Chłopicki',
    'General Kniaziewicz', 'General Krasiński', 'General Sokolnicki', 'Colonel Kozietulski',
  ],
  spanish: [
    'General Castaños', 'General Palafox', 'General Blake', 'General La Romana',
    'General Álvarez', 'El Empecinado', 'General Mina', 'General Morillo',
  ],
  bavarian: [
    'General Wrede', 'General Deroy', 'Crown Prince Ludwig', 'General Raglovich',
    'General Siebein', 'General Pappenheim', 'Colonel Seyssel', 'Prince Karl',
  ],
  saxon: [
    'General Thielmann', 'General Le Coq', 'General Zeschau', 'General Funck',
    'General Gablenz', 'General Langenau', 'Colonel Leyßer', 'Major Cerrini',
  ],
  swedish: [
    'General Adlercreutz', 'General Döbeln', 'General Sandels', 'Crown Prince Karl Johan',
    'Marshal Stedingk', 'Marshal Klingspor', 'General Skjöldebrand', 'Major Duncker',
  ],
  portuguese: [
    'General Silveira', 'General Lecor', 'General Bernardim Freire', 'General Gomes Freire',
    'General Alorna', 'General do Rego', 'General Leite', 'General Sepúlveda',
  ],
  danish: [
    'King Frederik', 'Prince Frederik of Hesse', 'General Ewald', 'General Peymann',
    'Landgrave Carl', 'Prince Christian August', 'Prince Christian Frederik', 'General Hegermann',
  ],
  neapolitan: [
    'King Joachim', 'General Guglielmo Pepe', 'General Florestano Pepe', 'General Filangieri',
    'General Colletta', 'General Lechi', 'General Rosaroll', 'General Manhès',
  ],
};

/** Regiments in an army's opening line: the kind, and its tile. */
type Deployment = [UnitType, number, number][];

/**
 * The starting armies. Each costs about the same at reinforcement prices (5,040 to 5,160
 * supply), so none is simply stronger. Deployments are Player 1's (the south); Player 2's
 * mirror them. Combined arms is the original army, deployed exactly as before. Only the
 * National corps, with an army's own regiments, differs between armies: `armyOf` picks the
 * right one and `doctrinesFor` lists what an army may choose. Boats take to the river near
 * where they are listed (see `launchBoats`).
 */
export const DOCTRINES: Record<ArmyDoctrine, { name: string } & ({ blurb: string; deploy: Deployment } | { nations: Partial<Record<Nation, { blurb: string; deploy: Deployment }>> })> = {
  balanced: {
    name: 'Combined arms',
    blurb: 'A solid line with skirmishers, guns and horse in support',
    deploy: [
      ['line_infantry', 5, 17], ['line_infantry', 7, 17], ['line_infantry', 9, 17], ['line_infantry', 11, 17], ['line_infantry', 13, 17], ['line_infantry', 15, 17],
      ['light_infantry', 4, 16], ['light_infantry', 16, 16],
      ['cannon', 8, 18], ['cannon', 12, 18],
      ['hussars', 2, 17], ['hussars', 18, 17],
      ['chasseurs', 10, 18],
    ],
  },
  cavalry: {
    name: 'Cavalry corps',
    blurb: 'Six regiments of horse for swift flanking; a thin line and one gun',
    deploy: [
      ['line_infantry', 7, 17], ['line_infantry', 9, 17], ['line_infantry', 11, 17], ['line_infantry', 13, 17],
      ['light_infantry', 10, 16],
      ['cannon', 10, 18],
      ['hussars', 2, 17], ['hussars', 4, 17], ['hussars', 16, 17], ['hussars', 18, 17],
      ['chasseurs', 3, 18], ['chasseurs', 17, 18],
    ],
  },
  light: {
    name: 'Light division',
    blurb: 'A screen of five skirmisher battalions and mounted rifles ahead of the line',
    deploy: [
      ['line_infantry', 7, 17], ['line_infantry', 9, 17], ['line_infantry', 11, 17], ['line_infantry', 13, 17],
      ['light_infantry', 2, 16], ['light_infantry', 6, 16], ['light_infantry', 10, 16], ['light_infantry', 14, 16], ['light_infantry', 18, 16],
      ['cannon', 8, 18],
      ['hussars', 12, 18],
      ['chasseurs', 3, 17], ['chasseurs', 17, 17],
    ],
  },
  artillery: {
    name: 'Grand battery',
    blurb: 'Four guns behind a strong line, for a battle of attrition',
    deploy: [
      ['line_infantry', 6, 17], ['line_infantry', 8, 17], ['line_infantry', 10, 17], ['line_infantry', 12, 17], ['line_infantry', 14, 17],
      ['light_infantry', 3, 16], ['light_infantry', 17, 16],
      ['cannon', 6, 18], ['cannon', 8, 18], ['cannon', 12, 18], ['cannon', 14, 18],
      ['hussars', 2, 17],
    ],
  },
  guard: {
    name: 'Guard corps',
    blurb: 'Three regiments of grenadiers to storm the center with grenade and bayonet; little horse and one gun',
    deploy: [
      ['grenadiers', 8, 17], ['grenadiers', 10, 17], ['grenadiers', 12, 17],
      ['line_infantry', 4, 17], ['line_infantry', 6, 17], ['line_infantry', 14, 17], ['line_infantry', 16, 17], ['line_infantry', 11, 18],
      ['light_infantry', 10, 16],
      ['cannon', 9, 18],
      ['hussars', 2, 17],
    ],
  },
  national: {
    name: 'National corps',
    nations: {
      british: {
        blurb: 'Royal Marines to go up the river and a Rocket Troop for artillery, with a long line and light troops round them',
        deploy: [
          ['marines', 3, 17], ['marines', 17, 17], ['rockets', 8, 18],
          ['line_infantry', 5, 17], ['line_infantry', 7, 17], ['line_infantry', 9, 17], ['line_infantry', 11, 17], ['line_infantry', 13, 17], ['line_infantry', 15, 17], ['line_infantry', 12, 18],
          ['light_infantry', 6, 16], ['light_infantry', 14, 16],
          ['hussars', 1, 17],
          ['chasseurs', 18, 18],
        ],
      },
      french: {
        blurb: 'Polish Lancers to ride down squares and the Young Guard pressing on ahead of a thin line',
        deploy: [
          ['lancers', 2, 17], ['lancers', 18, 17],
          ['young_guard', 8, 16], ['young_guard', 12, 16],
          ['line_infantry', 7, 17], ['line_infantry', 9, 17], ['line_infantry', 11, 17], ['line_infantry', 13, 17],
          ['light_infantry', 4, 16], ['light_infantry', 16, 16],
          ['cannon', 10, 18],
          ['hussars', 15, 18],
        ],
      },
      prussian: {
        blurb: 'Six battalions of Landwehr to come to close quarters, with Volunteer Jäger beside them to make every blow count',
        deploy: [
          ['landwehr', 3, 17], ['landwehr', 5, 17], ['landwehr', 7, 17], ['landwehr', 13, 17], ['landwehr', 15, 17], ['landwehr', 17, 17],
          ['volunteer_jaeger', 6, 16], ['volunteer_jaeger', 14, 16],
          ['line_infantry', 8, 18], ['line_infantry', 9, 17], ['line_infantry', 11, 17], ['line_infantry', 12, 18],
          ['cannon', 6, 18], ['cannon', 14, 18],
          ['hussars', 1, 17],
        ],
      },
      russian: {
        blurb: 'Two Position Batteries to sweep the center from behind a solid line, and Don Cossacks to ride in from the edges of the map',
        deploy: [
          ['position_battery', 8, 18], ['position_battery', 12, 18],
          ['line_infantry', 5, 17], ['line_infantry', 7, 17], ['line_infantry', 9, 17], ['line_infantry', 11, 17], ['line_infantry', 13, 17], ['line_infantry', 15, 17],
          ['light_infantry', 4, 16], ['light_infantry', 16, 16],
          ['cossacks', 1, 17], ['cossacks', 19, 17],
          ['hussars', 18, 18],
        ],
      },
      austrian: {
        blurb: 'Two Cavalry Batteries that gallop to wherever guns are needed, and a long line with Grenzer to hold whatever earthworks they dig',
        deploy: [
          ['cavalry_battery', 7, 18], ['cavalry_battery', 13, 18],
          ['grenzer', 4, 17], ['grenzer', 10, 17], ['grenzer', 16, 17],
          ['line_infantry', 6, 17], ['line_infantry', 8, 17], ['line_infantry', 12, 17], ['line_infantry', 14, 17], ['line_infantry', 9, 18], ['line_infantry', 11, 18],
          ['light_infantry', 10, 16],
          ['hussars', 2, 17],
        ],
      },
      polish: {
        blurb: 'Three regiments of Krakusi to hunt down enemy horse, and the 14th Cuirassiers to ride through cannon fire',
        deploy: [
          ['cuirassiers', 10, 18],
          ['krakusi', 1, 17], ['krakusi', 3, 18], ['krakusi', 18, 17],
          ['line_infantry', 5, 17], ['line_infantry', 7, 17], ['line_infantry', 9, 17], ['line_infantry', 11, 17], ['line_infantry', 13, 17], ['line_infantry', 15, 17],
          ['light_infantry', 4, 16], ['light_infantry', 16, 16],
          ['cannon', 8, 18],
        ],
      },
      spanish: {
        blurb: 'Garrochistas to charge and charge again, and three bands of Guerrilleros to live off the enemy\'s supply',
        deploy: [
          ['garrochistas', 2, 17], ['garrochistas', 18, 17],
          ['guerrilleros', 4, 16], ['guerrilleros', 10, 16], ['guerrilleros', 16, 16],
          ['line_infantry', 4, 17], ['line_infantry', 6, 17], ['line_infantry', 8, 17], ['line_infantry', 10, 17], ['line_infantry', 12, 17], ['line_infantry', 14, 17], ['line_infantry', 16, 17],
          ['cannon', 10, 18],
          ['hussars', 1, 18],
        ],
      },
      bavarian: {
        blurb: 'Two regiments of Dragoons to capture the enemy\'s guns, and Mountain Riflemen to shoot down from the hills',
        deploy: [
          ['dragoons', 2, 17], ['dragoons', 18, 17],
          ['mountain_riflemen', 6, 16], ['mountain_riflemen', 14, 16],
          ['line_infantry', 5, 17], ['line_infantry', 7, 17], ['line_infantry', 9, 17], ['line_infantry', 11, 17], ['line_infantry', 13, 17], ['line_infantry', 15, 17],
          ['light_infantry', 10, 16],
          ['cannon', 10, 18],
          ['chasseurs', 12, 18],
        ],
      },
      saxon: {
        blurb: 'The heavy horse of the Garde du Corps to storm earthworks and Zastrow\'s to take prisoners, with seven regiments of the line',
        deploy: [
          ['garde_du_corps', 8, 18], ['zastrow_cuirassiers', 12, 18],
          ['line_infantry', 4, 17], ['line_infantry', 6, 17], ['line_infantry', 8, 17], ['line_infantry', 10, 17], ['line_infantry', 12, 17], ['line_infantry', 14, 17], ['line_infantry', 16, 17],
          ['light_infantry', 5, 16], ['light_infantry', 15, 16],
          ['cannon', 10, 18],
          ['hussars', 2, 17],
        ],
      },
      swedish: {
        blurb: 'Two Horse Batteries to silence the enemy\'s guns, and three regiments of Finnish Infantry that fight on through their losses',
        deploy: [
          ['finnish_infantry', 7, 17], ['finnish_infantry', 10, 17], ['finnish_infantry', 13, 17],
          ['horse_battery', 8, 18], ['horse_battery', 12, 18],
          ['line_infantry', 3, 17], ['line_infantry', 5, 17], ['line_infantry', 9, 18], ['line_infantry', 11, 18], ['line_infantry', 15, 17],
          ['light_infantry', 4, 16], ['light_infantry', 16, 16],
          ['hussars', 18, 17],
        ],
      },
      portuguese: {
        blurb: 'The Lusitanian Legion to stretch the line right across the map, and the Ordenança to lie in ambush ahead of it',
        deploy: [
          ['lusitanian_legion', 4, 17], ['lusitanian_legion', 10, 17], ['lusitanian_legion', 16, 17],
          ['ordenanca', 3, 16], ['ordenanca', 8, 16], ['ordenanca', 12, 16], ['ordenanca', 17, 16],
          ['line_infantry', 1, 17], ['line_infantry', 7, 17], ['line_infantry', 13, 17], ['line_infantry', 19, 17],
          ['light_infantry', 6, 16], ['light_infantry', 14, 16],
          ['cannon', 10, 18],
          ['chasseurs', 12, 18],
        ],
      },
      danish: {
        blurb: 'Two flotillas of Gunboats to command the river and Ski Battalions to cross it, with a long line but no field guns',
        deploy: [
          ['gunboats', 10, 15], ['gunboats', 10, 16],
          ['ski_battalion', 6, 16], ['ski_battalion', 14, 16],
          ['line_infantry', 5, 17], ['line_infantry', 7, 17], ['line_infantry', 9, 17], ['line_infantry', 11, 17], ['line_infantry', 13, 17], ['line_infantry', 15, 17],
          ['light_infantry', 4, 16], ['light_infantry', 16, 16],
          ['hussars', 18, 17],
        ],
      },
      neapolitan: {
        blurb: 'Two battalions of the Real Africano to storm hills and villages, and Guards of Honour to cover their flanks',
        deploy: [
          ['real_africano', 8, 17], ['real_africano', 12, 17],
          ['guards_of_honour', 9, 18], ['guards_of_honour', 11, 18],
          ['line_infantry', 4, 17], ['line_infantry', 6, 17], ['line_infantry', 10, 17], ['line_infantry', 14, 17], ['line_infantry', 16, 17],
          ['light_infantry', 5, 16], ['light_infantry', 15, 16],
          ['cannon', 10, 18],
          ['chasseurs', 18, 17],
        ],
      },
    },
  },
};

/** A doctrine's opening line and description for one army. */
export const armyOf = (doctrine: ArmyDoctrine, nation: Nation): { blurb: string; deploy: Deployment } => {
  const d = DOCTRINES[doctrine];
  return 'deploy' in d ? d : d.nations[nation] ?? armyOf('balanced', nation);
};

/** The starting armies a nation may choose from. */
export const doctrinesFor = (nation: Nation) =>
  (Object.keys(DOCTRINES) as ArmyDoctrine[]).filter(k => { const d = DOCTRINES[k]; return 'deploy' in d || !!d.nations[nation]; });

export const isDoctrine = (v: unknown): v is ArmyDoctrine => typeof v === 'string' && Object.prototype.hasOwnProperty.call(DOCTRINES, v);

export const doctrineOf = (state: Pick<GameState, 'doctrines'>, player: number): ArmyDoctrine => state.doctrines?.[player] ?? 'balanced';

/** "6 line · 2 light · 2 guns · 2 hussars · 1 chasseurs" for a doctrine's starting army: its nation's own regiments first, then grenadiers. */
export const doctrineSummary = (doctrine: ArmyDoctrine, nation: Nation) => {
  const { deploy } = armyOf(doctrine, nation);
  const rank = (t: UnitType) => (UNITS[t].nation ? 0 : t === 'grenadiers' ? 1 : 2);
  return [...UNIT_TYPES].sort((a, b) => rank(a) - rank(b))
    .map(t => [deploy.filter(([u]) => u === t).length, UNITS[t].brief] as const)
    .filter(([n]) => n).map(([n, [one, many]]) => `${n} ${n === 1 ? one : many}`).join(' · ');
};

/** The men a doctrine's army starts with. */
export const doctrineMen = (doctrine: ArmyDoctrine, nation: Nation) =>
  armyOf(doctrine, nation).deploy.reduce((sum, [type]) => sum + createInitialRegiment('', type, 1, 0, 0, 0).men, 0);

/** Each army's best-known commander, until a player chooses another. */
export const DEFAULT_COMMANDERS: Record<Nation, string> = {
  british: 'General Wellington', french: 'Emperor Napoléon', prussian: 'Marshal Blücher', russian: 'Marshal Kutuzov',
  austrian: 'Archduke Charles', polish: 'Prince Poniatowski', spanish: 'General Castaños', bavarian: 'General Wrede',
  saxon: 'General Thielmann', swedish: 'General Adlercreutz', portuguese: 'General Silveira', danish: 'King Frederik',
  neapolitan: 'King Joachim',
};

/** A commander's name as typed: single spaces, at most 40 characters. */
export const normalizeCommander = (name: string) => name.replace(/\s+/g, ' ').trim().slice(0, 40);

/** Who commands a player's army in this battle: the chosen name, or the army's default. */
export const commanderOf = (state: Pick<GameState, 'nations' | 'commanders'>, player: number) =>
  normalizeCommander(state.commanders?.[player] ?? '') || DEFAULT_COMMANDERS[nationOf(state, player)];

/**
 * What each army calls its regiments, taken in turn as they are numbered. A name after `!`
 * belonged to one regiment alone, so it stands without a number until the list comes round again.
 */
const REGIMENT_NAMES: Record<Nation, Partial<Record<UnitType, string[]>>> = {
  british: {
    line_infantry: ["Line Infantry", "Fusiliers", "Regiment of Foot"],
    grenadiers: ["Foot Guards"],
    light_infantry: ["Light Infantry", "Rifles"],
    cannon: ["Royal Artillery", "Horse Artillery"],
    hussars: ["Royal Hussars", "Light Dragoons"],
    chasseurs: ["Chasseurs", "Mounted Rifles"],
    marines: ["Royal Marines"],
    rockets: ["Rocket Troop"],
  },
  french: {
    line_infantry: ["Garde Nationale", "Line Infantry", "Chasseurs à Pied"],
    grenadiers: ["Grenadiers de la Garde"],
    light_infantry: ["Voltigeurs", "Legion"],
    cannon: ["Artillerie à Pied", "Artillerie de Marine"],
    hussars: ["Hussards", "Chasseurs"],
    chasseurs: ["Chasseurs à Cheval", "Dragons"],
    lancers: ["Lanciers Polonais"],
    young_guard: ["Tirailleurs de la Garde", "Voltigeurs de la Garde"],
  },
  // The Prussian line went by province or town.
  prussian: {
    line_infantry: ["Pommersche Infanterie", "Schlesische Infanterie", "Leib-Infanterie", "Kolberger Infanterie"],
    grenadiers: ["Garde-Grenadiere"],
    light_infantry: ["Jäger", "Schützen"],
    cannon: ["Fußartillerie", "Reitende Artillerie"],
    hussars: ["Leib-Husaren"],
    chasseurs: ["Litauische Dragoner", "Neumärkische Dragoner"],
    landwehr: ["Kurmärkische Landwehr", "Schlesische Landwehr", "Pommersche Landwehr", "Ostpreußische Landwehr"],
    volunteer_jaeger: ["Freiwillige Jäger"],
  },
  // The Russian line went by town, and its horse by the names it was raised under.
  russian: {
    line_infantry: ["Smolensk Infantry", "Moscow Infantry", "Ladoga Infantry", "Poltava Infantry"],
    grenadiers: ["Pavlovsky Grenadiers"],
    light_infantry: ["Yegers", "Guard Yegers"],
    cannon: ["Foot Artillery", "Horse Artillery"],
    hussars: ["Akhtyrka Hussars", "Pavlograd Hussars"],
    chasseurs: ["Nezhin Mounted Yegers", "Chernigov Mounted Yegers"],
    cossacks: ["Don Cossacks", "Ataman Cossacks"],
    position_battery: ["Position Battery"],
  },
  // Austrian regiments bore the names of their colonels-in-chief; the 4th was Vienna's own.
  austrian: {
    line_infantry: ["Hoch- und Deutschmeister", "Infanterie Erzherzog Carl", "Infanterie Vogelsang", "Infanterie Bellegarde"],
    grenadiers: ["Ungarische Grenadiere"],
    light_infantry: ["Feldjäger"],
    cannon: ["Feldartillerie"],
    hussars: ["Husaren Hessen-Homburg", "Husaren Liechtenstein"],
    chasseurs: ["Chevauxlegers O'Reilly", "Chevauxlegers Klenau"],
    // The regiments that held Malborghetto and the Predil in 1809 come first.
    grenzer: ["!Oguliner Grenzer", "!Szluiner Grenzer", "!Liccaner Grenzer", "!Warasdiner Grenzer"],
    cavalry_battery: ["!Kavalleriebatterie Zadrazill", "Kavalleriebatterie"],
  },
  // The Duchy's first three legions were raised at Warsaw, Kalisz and Poznań.
  polish: {
    line_infantry: ["Piechota Warszawska", "Piechota Kaliska", "Piechota Poznańska"],
    grenadiers: ["Grenadierzy"],
    light_infantry: ["Woltyżerowie"],
    cannon: ["Artyleria Piesza", "Artyleria Konna"],
    hussars: ["Huzarzy"],
    chasseurs: ["Strzelcy Konni"],
    krakusi: ["Krakusi"],
    cuirassiers: ["!14. Pułk Kirasjerów"],
  },
  spanish: {
    line_infantry: ["Infantería del Rey", "Infantería de Zamora", "Infantería de África", "Infantería de la Corona"],
    grenadiers: ["Granaderos Provinciales"],
    light_infantry: ["Voluntarios de Cataluña", "Voluntarios de Aragón"],
    cannon: ["Real Artillería", "Artillería a Caballo"],
    hussars: ["Húsares de María Luisa"],
    chasseurs: ["Dragones del Rey", "Dragones de Almansa"],
    garrochistas: ["!Lanceros de Jerez", "!Lanceros de Utrera"],
    guerrilleros: ["!Partida del Empecinado", "!Partida del Cura Merino", "!Partida de Espoz y Mina"],
  },
  // Bavaria's regiments in the order they were numbered in 1808, so that each name meets its own number.
  bavarian: {
    line_infantry: [
      "Leib-Infanterie", "Infanterie Kronprinz", "Infanterie Prinz Karl", "Infanterie Salern", "Infanterie Preysing",
      "Infanterie Herzog Wilhelm", "Infanterie Löwenstein", "Infanterie Herzog Pius", "Infanterie Ysenburg", "Infanterie Junker",
    ],
    grenadiers: ["Leib-Grenadiere"],
    light_infantry: ["Leichte Infanterie"],
    cannon: ["Linienbatterie", "Leichte Batterie"],
    hussars: ["Husaren"],
    chasseurs: ["Chevaulegers Kronprinz", "Chevaulegers König", "Chevaulegers Leiningen", "Chevaulegers Bubenhofen"],
    dragoons: ["!Dragoner Taxis", "!Dragoner Minucci"],
    mountain_riflemen: ["!Gebirgsschützen Tölz", "!Gebirgsschützen Miesbach"],
  },
  // Saxon regiments had no numbers, only the names of their colonels-in-chief: here they stand in their order of rank.
  saxon: {
    line_infantry: [
      "Infanterie König", "Infanterie von Cerrini", "Infanterie Prinz Anton", "Infanterie Prinz Clemens", "Infanterie Prinz Maximilian", "Infanterie von Burgsdorff",
      "Infanterie Prinz Friedrich August", "Infanterie von Low", "Infanterie von Oebschelwitz", "Infanterie von Dyherrn", "Infanterie von Niesemeuschel", "Infanterie von Rechten",
    ],
    grenadiers: ["Leib-Grenadier-Garde"],
    light_infantry: ["Schützen"],
    cannon: ["Fußartillerie"],
    hussars: ["Sächsische Husaren"],
    chasseurs: ["Chevaulegers Prinz Clemens", "Chevaulegers Prinz Albrecht", "Chevaulegers Prinz Johann", "Chevaulegers von Polenz"],
    garde_du_corps: ["!Regiment Garde du Corps"],
    zastrow_cuirassiers: ["!Kürassiere von Zastrow"],
  },
  // Swedish regiments belonged to their provinces, and carried their arms: the flags in `flags.ts` stand in this same order.
  swedish: {
    line_infantry: [
      "Upplands Regemente", "Skaraborgs Regemente", "Södermanlands Regemente", "Kronobergs Regemente", "Jönköpings Regemente", "Dalregementet",
      "Hälsinge Regemente", "Älvsborgs Regemente", "Västmanlands Regemente", "Kalmar Regemente", "Närke-Värmlands Regemente", "Västerbottens Regemente",
    ],
    grenadiers: ["Livgrenadjärregementet"],
    light_infantry: ["Savolax Jägare", "Karelska Jägare"],
    cannon: ["Göta Artilleri", "Svea Artilleri", "Finska Artilleriet"],
    hussars: ["Mörnerska Husarerna", "Livregementets Husarer"],
    chasseurs: ["Smålands Lätta Dragoner", "Skånska Karabinjärer"],
    // Finland's regiments, until Sweden lost the country in 1809.
    finnish_infantry: ["!Björneborgs Regemente", "!Åbo Läns Regemente", "!Tavastehus Regemente"],
    horse_battery: ["Wendes Ridande Artilleri"],
  },
  // The first twelve Portuguese regiments as numbered in 1806, each with the name it had before.
  portuguese: {
    line_infantry: [
      "Infantaria de Lippe", "Infantaria de Lagos", "Infantaria de Olivença", "Infantaria de Freire", "Infantaria de Elvas", "Infantaria do Porto",
      "Infantaria de Setúbal", "Infantaria de Évora", "Infantaria de Viana", "Infantaria de Lisboa", "Infantaria de Almeida", "Infantaria de Chaves",
    ],
    grenadiers: ["Granadeiros"],
    light_infantry: ["Caçadores"],
    cannon: ["Artilharia de Lisboa", "Artilharia do Algarve", "Artilharia de Estremoz", "Artilharia do Porto"],
    hussars: ["Legião de Tropas Ligeiras"],
    chasseurs: ["Cavalaria de Alcântara", "Cavalaria de Moura", "Cavalaria de Olivença", "Cavalaria de Mecklemburgo"],
    lusitanian_legion: ["Leal Legião Lusitana"],
    ordenanca: ["!Ordenanças de Braga", "!Ordenanças da Guarda", "!Ordenanças de Abrantes", "!Ordenanças de Lagos", "!Ordenanças de Coruche", "!Ordenanças de Alcácer do Sal"],
  },
  // Danish regiments first and Norwegian ones after them, in the order of their flags in `flags.ts`.
  danish: {
    line_infantry: [
      "Danske Livregiment", "Norske Livregiment", "Kongens Regiment", "Dronningens Livregiment", "Kronprinsens Regiment", "Fynske Regiment",
      "Jyske Regiment", "Oldenborgske Regiment", "Søndenfjeldske Regiment", "Nordenfjeldske Regiment", "Telemarkske Regiment", "Oplandske Regiment",
    ],
    grenadiers: ["Livgarden til Fods"],
    light_infantry: ["Slesvigske Jægere", "Norske Jægere"],
    cannon: ["Kongelige Artilleri", "Norske Artilleri"],
    hussars: ["Husarregimentet"],
    chasseurs: ["Fynske Lette Dragoner", "Jyske Lette Dragoner"],
    gunboats: ["!Roflotillen ved Vordingborg", "!Roflotillen i Ulvshale Løb"],
    ski_battalion: ["!Nordenfjeldske Skiløberbataljon", "!Søndenfjeldske Skiløberbataljon"],
  },
  // Murat's line regiments by number: eight had names as well, of which the 7th, the Real Africano, stands on its own below.
  neapolitan: {
    line_infantry: [
      "Fanteria del Re", "Fanteria della Regina", "Fanteria Real Principe", "Fanteria Real Sannita", "Fanteria Real Calabria", "Fanteria di Napoli",
      "Fanteria di Linea", "Fanteria Principe Luciano", "Fanteria di Linea", "Fanteria di Linea", "Fanteria di Linea", "Fanteria di Linea",
    ],
    grenadiers: ["Granatieri della Guardia"],
    light_infantry: ["Fanteria Leggera"],
    cannon: ["Artiglieria a Piedi", "Artiglieria a Cavallo"],
    hussars: ["Veliti a Cavallo", "Ussari della Guardia"],
    chasseurs: ["Cavalleggeri"],
    real_africano: ["Real Africano"],
    guards_of_honour: ["!Guardie d'Onore di Napoli", "!Guardie d'Onore di Terra di Lavoro"],
  },
};

const generateRegimentName = (type: UnitType, nation: Nation, index: number): string => {
  const names = REGIMENT_NAMES[nation][type] ?? [UNITS[type].label], name = names[index % names.length];
  if (!name.startsWith('!')) return `${getOrdinal(index + 1)} ${name}`;
  const round = Math.floor(index / names.length);
  return round ? `${getOrdinal(round + 1)} ${name.slice(1)}` : name.slice(1);
};

const generateStandardColor = (rand: () => number = Math.random) => {
  const colors = ["#b22222", "#4682b4", "#556b2f", "#daa520", "#4b0082", "#2f4f4f", "#8b4513", "#2e8b57"];
  return colors[Math.floor(rand() * colors.length)];
};

/** Whether a player already has as many regiments of this kind in the field as an army may. */
export const atUnitLimit = (regiments: Regiment[], owner: number, type: UnitType) =>
  regiments.filter(r => r.owner === owner && r.type === type).length >= (UNITS[type].limit ?? Infinity);

export const SUPPLY_PER_TURN = 50;
export const SUPPLY_NODE_BONUS = 25;

/** The enemy regiment, if any, that waylays the convoys from a Command Center or a supply node. */
export const raiderOf = (tile: Tile, regiments: Regiment[]): Regiment | undefined =>
  incomeFrom(tile)
    ? regiments.find(r => r.owner !== tile.owner && r.men > 0 && Math.max(Math.abs(r.x - tile.x), Math.abs(r.y - tile.y)) <= (UNITS[r.type].raids ?? -1))
    : undefined;

/** The supply a tile pays its owner each turn. */
const incomeFrom = (tile: Tile) => (!tile.owner ? 0 : tile.terrain === 'command_center' ? SUPPLY_PER_TURN : tile.terrain === 'supply_node' ? SUPPLY_NODE_BONUS : 0);

/** The supply that comes in as a player's turn begins, and how much of it goes to the enemy instead, and to which raiders. */
export const supplyIncome = (state: Pick<GameState, 'map' | 'regiments'>, player: number): { gained: number; taken: number; raids: Map<Regiment, number> } => {
  let gained = 0, taken = 0;
  const raids = new Map<Regiment, number>();
  for (const tile of state.map.flat().filter(t => t.owner === player)) {
    const raider = raiderOf(tile, state.regiments), due = incomeFrom(tile);
    if (!raider) { gained += due; continue; }
    taken += due;
    raids.set(raider, (raids.get(raider) ?? 0) + due);
  }
  return { gained, taken, raids };
};

/**
 * Where the regiments that choose their arrival may turn up, besides beside their Command
 * Center (or instead, for those marked `only`): never within `clearOf` tiles of an enemy
 * regiment, nor in the `homeRows` rows on the enemy's side of the map.
 */
const ARRIVALS: Record<ArrivalPlace, { place: string; not: string; clearOf: number; homeRows: number; only?: boolean; open: (tile: Tile) => boolean }> = {
  edges: { place: `on the left or right edge of the map (x 0 or ${MAP_SIZE - 1})`, not: 'not in the enemy\'s 4 home rows', clearOf: 3, homeRows: 4, open: t => (t.x === 0 || t.x === MAP_SIZE - 1) && dry(t) },
  river: { place: 'on the river in your half of the map', not: '', clearOf: 3, homeRows: MAP_SIZE / 2, only: true, open: t => t.terrain === 'river' },
};
/** Ground on which a reinforcement on foot, on horseback or with guns may fall in. */
const dry = (t: Tile) => t.terrain !== 'river' && t.terrain !== 'mountain';

const arrivalOf = (type: UnitType) => { const at = UNITS[type].arrives; return at && ARRIVALS[at]; };

/** Whether a kind of regiment may arrive elsewhere than beside its Command Center. */
export const choosesArrival = (type: UnitType) => !!UNITS[type].arrives;

/** Where a kind of regiment may arrive, in a few words, for the player who is about to choose. */
export const arrivalPlace = (type: UnitType) => {
  const a = arrivalOf(type);
  return a?.only ? a.place : `${a ? `${a.place}, or ` : ''}beside your Command Center`;
};

/** The rule in full, for a player who picked a tile that will not do. */
export const arrivalRule = (type: UnitType) => {
  const a = arrivalOf(type), clear = a && `more than ${a.clearOf} tiles from every enemy regiment.`;
  if (a?.only) return `They need an empty tile ${a.place}, ${clear}`;
  return `They need an empty tile ${a ? `${a.place} or ` : ''}beside your Command Center: not a river or a hill` + (a ? `, ${a.not}, and ${clear}` : '.');
};

/**
 * The tiles where a reinforcement may arrive, best first: the empty ones beside its army's
 * Command Center, then for those that choose their arrival the ones open to them elsewhere,
 * the farthest forward first. No one arrives on a hill, and only boats on the river.
 */
export const arrivalTiles = (state: Pick<GameState, 'map' | 'regiments'>, owner: number, type: UnitType): { x: number; y: number }[] => {
  const { map, regiments } = state, a = arrivalOf(type);
  const free = (x: number, y: number) => !!map[y]?.[x] && !regiments.some(r => r.x === x && r.y === y);
  const tiles: { x: number; y: number }[] = [];
  const cc = map.flat().find(t => t.terrain === 'command_center' && t.owner === owner);
  if (cc && !a?.only) for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    if (free(cc.x + dx, cc.y + dy) && dry(map[cc.y + dy][cc.x + dx])) tiles.push({ x: cc.x + dx, y: cc.y + dy });
  }
  // Player 1's enemy lives in the north, Player 2's in the south.
  if (a) for (const t of (owner === 1 ? map : [...map].reverse()).flat()) {
    const fromEnemyEdge = owner === 1 ? t.y : MAP_SIZE - 1 - t.y;
    if (!a.open(t) || fromEnemyEdge < a.homeRows || !free(t.x, t.y) || tiles.some(o => o.x === t.x && o.y === t.y)) continue;
    if (regiments.some(r => r.owner !== owner && Math.max(Math.abs(r.x - t.x), Math.abs(r.y - t.y)) <= a.clearOf)) continue;
    tiles.push({ x: t.x, y: t.y });
  }
  return tiles;
};

/** The tiles where a regiment that chooses its arrival may turn up now, in words: "x=0 y=8-16,18; x=2 y=9; …". */
export const describeArrivals = (state: Pick<GameState, 'map' | 'regiments'>, owner: number, type: UnitType): string => {
  const tiles = arrivalTiles(state, owner, type), runs = new Map<number, number[][]>();
  for (const t of [...tiles].sort((a, b) => a.x - b.x || a.y - b.y)) {
    const column = runs.get(t.x) ?? [], last = column[column.length - 1];
    if (last && last[1] === t.y - 1) last[1] = t.y; else column.push([t.y, t.y]);
    runs.set(t.x, column);
  }
  return [...runs].map(([x, rows]) => `x=${x} y=${rows.map(([a, b]) => (a === b ? a : `${a}-${b}`)).join(',')}`).join('; ') || 'no tile is open';
};

/** Why a player cannot call up this kind of regiment now, or null if they can. */
export const reinforcementProblem = (state: Pick<GameState, 'map' | 'regiments' | 'supply' | 'nations'>, owner: number, type: UnitType): string | null => {
  const { label, limit, cost, nation } = UNITS[type];
  if (!mayField(nationOf(state, owner), type)) return `Only the ${NATIONS[nation!].adjective} army can raise the ${label}.`;
  if (state.supply[owner] < cost) return `Insufficient supply for ${label}. Need ${cost}, have ${state.supply[owner]}.`;
  if (atUnitLimit(state.regiments, owner, type)) return `No more ${severalOf(type)} to call on: an army may field ${limit === 1 ? 'only one' : `at most ${limit}`} at once.`;
  if (!arrivalTiles(state, owner, type).length) return arrivalOf(type)?.only ? `${label} have nowhere to arrive. ${arrivalRule(type)}` : 'No space around the Command Center for reinforcements.';
  return null;
};

/**
 * Calls up a reinforcement for the player whose turn it is: beside the Command Center, or at
 * `at` for those that choose. Shared by the buttons and the `spawn` command.
 */
export const raiseRegiment = (state: GameState, type: UnitType, at?: { x: number; y: number }): { error: string } | { state: GameState; regiment: Regiment } => {
  const owner = state.currentPlayer, { label, cost } = UNITS[type];
  const problem = reinforcementProblem(state, owner, type);
  if (problem) return { error: problem };
  if (at && !choosesArrival(type)) return { error: `Reinforcements arrive beside the Command Center: you cannot choose the tile for the ${label}.` };
  const tiles = arrivalTiles(state, owner, type);
  const tile = at ? tiles.find(t => t.x === at.x && t.y === at.y) : tiles[0];
  if (!tile) return { error: `${label} cannot arrive at ${at!.x}:${at!.y}. ${arrivalRule(type)}` };

  const { id, idCounters } = nextRegimentId(state, owner, type);
  const index = state.regiments.filter(r => r.owner === owner && r.type === type).length;
  // Reinforcements cannot move or attack on the turn they arrive.
  const regiment: Regiment = { ...createInitialRegiment(id, type, owner, tile.x, tile.y, index, undefined, nationOf(state, owner)), mp: 0, hasAttacked: true };
  return {
    regiment,
    state: {
      ...state,
      idCounters,
      regiments: [...state.regiments, regiment],
      supply: { ...state.supply, [owner]: state.supply[owner] - cost },
      tally: bumpTally(state.tally, owner, { raised: 1, raisedMen: regiment.men, supplySpent: cost }),
    },
  };
};

export const createInitialRegiment = (
  id: string,
  type: UnitType,
  owner: number,
  x: number,
  y: number,
  index: number,
  facing: Facing = owner === 1 ? 'north' : 'south',
  nation: Nation = DEFAULT_NATIONS[owner] ?? 'british'
): Regiment => {
  const { men, attack, defense, mp, range, standard } = UNITS[type];

  return {
    id,
    name: generateRegimentName(type, nation, index),
    type,
    owner,
    standardColor: standard ?? generateStandardColor(),
    x,
    y,
    facing,
    men,
    maxMen: men,
    attack,
    defense,
    mp,
    maxMp: mp,
    range,
    isEntrenched: false,
    isBoxFormation: false,
    isPalisaded: false,
    hasAttacked: false,
  };
};

/** A battlefield; pass a seeded generator to get the same map every time. */
export const generateMap = (rand: () => number = Math.random): Tile[][] => {
  const map: Tile[][] = [];
  for (let y = 0; y < MAP_SIZE; y++) {
    const row: Tile[] = [];
    for (let x = 0; x < MAP_SIZE; x++) {
      let terrain: Tile['terrain'] = 'grass';
      const roll = rand();
      if (roll < 0.1) terrain = 'forest';
      else if (roll < 0.18) terrain = 'mountain'; // Hills
      row.push({ x, y, terrain });
    }
    map.push(row);
  }

  // Generate continuous river
  let riverX = Math.floor(rand() * (MAP_SIZE - 4)) + 2;
  for (let y = 0; y < MAP_SIZE; y++) {
    map[y][riverX].terrain = 'river';
    const move = rand();
    if (move < 0.2 && riverX > 1) riverX--;
    else if (move > 0.8 && riverX < MAP_SIZE - 2) riverX++;
    if (rand() > 0.5 && riverX < MAP_SIZE - 1) {
      map[y][riverX + 1].terrain = 'river';
    }
  }

  // Generate continuous road
  let roadY = Math.floor(rand() * (MAP_SIZE - 4)) + 2;
  for (let x = 0; x < MAP_SIZE; x++) {
    map[roadY][x].terrain = 'road';
    const move = rand();
    if (move < 0.1 && roadY > 1) roadY--;
    else if (move > 0.9 && roadY < MAP_SIZE - 2) roadY++;
  }

  // Generate building clusters (villages)
  for (let i = 0; i < 4; i++) {
    const startX = Math.floor(rand() * (MAP_SIZE - 4)) + 2;
    const startY = Math.floor(rand() * (MAP_SIZE - 4)) + 2;
    for (let dy = 0; dy < 2; dy++) {
      for (let dx = 0; dx < 2; dx++) {
        if (map[startY + dy][startX + dx].terrain !== 'river') {
          map[startY + dy][startX + dx].terrain = 'buildings';
        }
      }
    }
  }

  // Generate Capture Point (center)
  const centerX = Math.floor(MAP_SIZE / 2);
  const centerY = Math.floor(MAP_SIZE / 2);
  map[centerY][centerX].terrain = 'capture_point';
  map[centerY][centerX].owner = 0;

  // Generate Supply Nodes (max 3) - around the center
  let nodesPlaced = 0;
  const radius = 4;
  while (nodesPlaced < 3) {
    const x = Math.floor(rand() * (radius * 2 + 1)) + (centerX - radius);
    const y = Math.floor(rand() * (radius * 2 + 1)) + (centerY - radius);
    
    // Ensure it's within map bounds and not the capture point
    if (x >= 0 && x < MAP_SIZE && y >= 0 && y < MAP_SIZE && (x !== centerX || y !== centerY)) {
      const tile = map[y][x];
      if (tile.terrain === 'grass' || tile.terrain === 'forest' || tile.terrain === 'road') {
        tile.terrain = 'supply_node';
        tile.owner = 0; // Neutral
        nodesPlaced++;
      }
    }
  }

  return map;
};

/** One step of a march: the tile it ends on, and the movement points it takes. */
export interface Step { x: number; y: number; mp: number }

/**
 * The steps a regiment can take from a tile, before asking who stands in the way. Everyone
 * marches along the rows and columns. Boats follow the river whichever way it bends, and
 * strike their masts to pass beneath a bridge: they cannot stop there, so it is one step two
 * tiles long.
 */
export const stepsFrom = (x: number, y: number, unit: Pick<Regiment, 'type'>, map: Tile[][]): Step[] => {
  const steps: Step[] = [];
  const add = (t: Tile | undefined, more = 0) => { if (t) steps.push({ x: t.x, y: t.y, mp: getTerrainMpCost(t.terrain, unit) + more }); };
  if (!isAfloat(unit)) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) add(map[y + dy]?.[x + dx]);
    return steps;
  }
  const river = (tx: number, ty: number) => { const t = map[ty]?.[tx]; return t?.terrain === 'river' ? t : undefined; };
  for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) {
    if (!dx && !dy) continue;
    add(river(x + dx, y + dy));
    const over = dy ? map[y + dy]?.[x + dx]?.terrain : undefined;
    if (over === 'road' || over === 'supply_node') for (const side of [-1, 0, 1]) add(river(x + dx + side, y + dy * 2), 1);
  }
  return steps;
};

/** What it costs a regiment to step to a tile at a click, corners included, or null if one step does not lead there. */
export const stepCost = (unit: Pick<Regiment, 'type' | 'x' | 'y'>, x: number, y: number, map: Tile[][]): number | null => {
  if (!isAfloat(unit)) return Math.max(Math.abs(unit.x - x), Math.abs(unit.y - y)) === 1 ? getTerrainMpCost(map[y][x].terrain, unit) : null;
  const there = stepsFrom(unit.x, unit.y, unit, map).filter(s => s.x === x && s.y === y);
  return there.length ? Math.min(...there.map(s => s.mp)) : null;
};

export const findPath = (
  start: { x: number, y: number },
  end: { x: number, y: number },
  movingUnit: Regiment,
  regiments: Regiment[],
  map: Tile[][]
): { path: Step[], cost: number } | null => {
  // Simple Dijkstra for shortest path with terrain costs
  const queue: { x: number, y: number, path: Step[], cost: number }[] = [
    { ...start, path: [], cost: 0 }
  ];
  const visited = new Map<string, number>();
  visited.set(`${start.x},${start.y}`, 0);

  let bestPath: { path: Step[], cost: number } | null = null;

  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const current = queue.shift()!;

    if (current.x === end.x && current.y === end.y) {
      if (!bestPath || current.cost < bestPath.cost) {
        bestPath = { path: current.path, cost: current.cost };
      }
      continue;
    }

    if (bestPath && current.cost >= bestPath.cost) continue;

    for (const neighbor of stepsFrom(current.x, current.y, movingUnit, map)) {
      // Check if tile is occupied by another unit (except the moving unit itself at the start)
      if (regiments.some(r => r.x === neighbor.x && r.y === neighbor.y && r.id !== movingUnit.id)) continue;

      // ZoC check
      const zoc = getZoCStatus(neighbor.x, neighbor.y, movingUnit, regiments);
      if (!zoc.canPass) continue;

      const newCost = current.cost + neighbor.mp;
      const key = `${neighbor.x},${neighbor.y}`;
      
      if (!visited.has(key) || visited.get(key)! > newCost) {
        visited.set(key, newCost);
        queue.push({
          x: neighbor.x,
          y: neighbor.y,
          path: [...current.path, neighbor],
          cost: newCost
        });
      }
    }
  }

  return bestPath;
};

/** What cover a tile gives the regiment on it, as a share of the damage it is spared; below 0 it suffers more. */
export const getTerrainDefenseBonus = (terrain: Tile['terrain'], unit?: Pick<Regiment, 'type'> | null): number => {
  const own = unit && UNITS[unit.type].ground?.[terrain]?.cover;
  if (own != null) return own;
  switch (terrain) {
    case 'forest': return 0.5;
    case 'mountain': return 0.3;
    case 'buildings': return 0.4;
    case 'river': return -0.2;
    case 'command_center': return 0.6;
    case 'supply_node': return 0.3;
    case 'capture_point': return -0.3;
    default: return 0;
  }
};

/** The movement points a tile costs to enter; `unit` is who is marching, as some know rivers or hills better than others. Boats never leave the river. */
export const getTerrainMpCost = (terrain: Tile['terrain'], unit?: Pick<Regiment, 'type'> | null): number => {
  const own = unit && UNITS[unit.type].ground?.[terrain]?.mp;
  if (own != null) return own;
  if (unit && isAfloat(unit)) return Infinity;
  switch (terrain) {
    case 'mountain': return 2;
    case 'river': return 3;
    case 'road': return 0.5;
    default: return 1;
  }
};

/** The way a regiment faces after a step: along it, or to the side when it goes from corner to corner. */
export const facingAfter = (from: { x: number; y: number }, to: { x: number; y: number }, facing: Facing): Facing => {
  const dx = to.x - from.x, dy = to.y - from.y;
  if (Math.abs(dy) > Math.abs(dx)) return dy > 0 ? 'south' : 'north';
  return dx > 0 ? 'east' : dx < 0 ? 'west' : facing;
};

/** How far a regiment shoots from where it stands: some see farther from a height. */
export const rangeAt = (r: Pick<Regiment, 'type' | 'range' | 'x' | 'y'>, map: Tile[][]): number =>
  r.range + (UNITS[r.type].ground?.[map[r.y][r.x].terrain]?.range ?? 0);

/**
 * Boats start on the river, wherever it runs on this map: on the free tile nearest to where
 * the plan has them, in their own six rows if there is one.
 */
const launchBoats = (regiments: Regiment[], map: Tile[][]) => {
  for (const boat of regiments.filter(isAfloat)) {
    const home = (t: Tile) => (boat.owner === 1 ? MAP_SIZE - 1 - t.y : t.y) < 6 ? 0 : MAP_SIZE * 2;
    const far = (t: Tile) => home(t) + Math.abs(t.x - boat.x) + Math.abs(t.y - boat.y);
    const [berth] = map.flat().filter(t => t.terrain === 'river' && !regiments.some(r => r !== boat && r.x === t.x && r.y === t.y)).sort((a, b) => far(a) - far(b));
    if (berth) Object.assign(boat, { x: berth.x, y: berth.y });
  }
};

export const getInitialState = (
  nations: { [player: number]: Nation } = DEFAULT_NATIONS,
  seed: string = randomSeed(),
  doctrines: { [player: number]: ArmyDoctrine } = { 1: 'balanced', 2: 'balanced' },
): GameState => {
  const rand = seededRandom(seed);
  const map = generateMap(rand);
  const reg = (id: string, type: UnitType, owner: number, x: number, y: number, index: number) =>
    createInitialRegiment(id, type, owner, x, y, index, undefined, nations[owner]);
  
  // Place Command Centers
  // Player 1 (Bottom)
  map[19][10] = { x: 10, y: 19, terrain: 'command_center', owner: 1 };
  // Player 2 (Top)
  map[0][10] = { x: 10, y: 0, terrain: 'command_center', owner: 2 };

  // Each army from its doctrine: Player 2 (north) mirrors Player 1's deployment. Player 2 is
  // listed first, as it always was, so a map code still gives the same colours.
  const army = (owner: number): Regiment[] => {
    const counts: Partial<Record<UnitType, number>> = {};
    return armyOf(doctrines[owner] ?? 'balanced', nations[owner]).deploy.map(([type, x, y]) => {
      const index = counts[type] ?? 0;
      counts[type] = index + 1;
      return reg(`p${owner}-${UNITS[type].id}${index + 1}`, type, owner, x, owner === 1 ? y : 19 - y, index);
    });
  };
  const regiments: Regiment[] = [...army(2), ...army(1)];
  launchBoats(regiments, map);
  // The colours come from the map code too, so a rematch looks the same.
  for (const r of regiments) { const c = generateStandardColor(rand); r.standardColor = UNITS[r.type].standard ?? c; }

  return {
    map,
    regiments,
    turn: 1,
    currentPlayer: 1,
    selectedUnitId: null,
    winner: null,
    animations: [],
    supply: { 1: 100, 2: 100 },
    capturePointOwner: null,
    capturePointTurns: 0,
    battlefieldLogs: ["Welcome Commander. 19th Century Warfare Simulation Active."],
    cliHistory: [],
    gameMode: null,
    aiConfigs: {
      1: { provider: 'gemini', apiKey: '', model: DEFAULT_MODELS.gemini, claudeApiKey: '', claudeModel: DEFAULT_MODELS.claude, openaiApiKey: '', openaiModel: DEFAULT_MODELS.openai, openrouterApiKey: '', openrouterModel: DEFAULT_MODELS.openrouter, thinkingLevel: DEFAULT_THINKING_LEVEL, langsmithApiKey: '', langsmithProject: 'regiments-p1' },
      2: { provider: 'gemini', apiKey: '', model: DEFAULT_MODELS.gemini, claudeApiKey: '', claudeModel: DEFAULT_MODELS.claude, openaiApiKey: '', openaiModel: DEFAULT_MODELS.openai, openrouterApiKey: '', openrouterModel: DEFAULT_MODELS.openrouter, thinkingLevel: DEFAULT_THINKING_LEVEL, langsmithApiKey: '', langsmithProject: 'regiments-p2' }
    },
    monologueHistory: [],
    nations: { ...nations },
    doctrines: { ...doctrines },
    seed,
    startedAt: Date.now(),
    battleId: `${seed}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`,
    tally: { 1: openingTally(regiments, 1), 2: openingTally(regiments, 2) },
    timeline: [snapshot({ regiments }, 0, 0)],
    // Start numbering reinforcements after the starting regiments, so no id is ever reused.
    idCounters: regiments.reduce<Record<string, number>>((acc, r) => {
      const m = /^(p\d+-[a-z]+?)(\d+)$/.exec(r.id);
      if (m) acc[m[1]] = Math.max(acc[m[1]] ?? 0, Number(m[2]));
      return acc;
    }, {}),
  };
};

/** In Human vs AI, the LLM general commands Player 2 unless you chose to play second. */
export const VERSUS_AI_PLAYER = 2;

/** The player the AI general commands in Human vs AI. */
export const aiPlayerOf = (state: Pick<GameState, 'aiPlayer'>) => state.aiPlayer ?? VERSUS_AI_PLAYER;

/** The player you command in Human vs AI. */
export const humanPlayerOf = (state: Pick<GameState, 'aiPlayer'>) => 3 - aiPlayerOf(state);

/** Whether an LLM general commands this player: both in AI Gameplay, one side in Human vs AI. */
export const isAiPlayer = (state: Pick<GameState, 'gameMode' | 'aiPlayer'>, player: number) =>
  state.gameMode === 'ai' || (state.gameMode === 'versus' && player === aiPlayerOf(state));

// -- Idle regiments ------------------------------------------------------------------

/**
 * A player's regiments that have done nothing yet this turn: not moved, fought, turned,
 * dug in, formed square, raised palisades or been told to hold. Fresh reinforcements
 * (which cannot act yet) never count.
 */
export const idleRegiments = (state: Pick<GameState, 'regiments'>, player: number) =>
  state.regiments.filter(r =>
    r.owner === player && r.mp === r.maxMp && !r.hasAttacked &&
    !r.isEntrenched && !r.isPalisaded && !r.isBoxFormation && !r.holding);

/** One line for the roll call: where a regiment is, and what it could do right now. */
export const describeIdle = (state: Pick<GameState, 'regiments' | 'map'>, r: Regiment) => {
  const dist = (e: Regiment) => Math.max(Math.abs(e.x - r.x), Math.abs(e.y - r.y));
  const enemies = state.regiments.filter(e => e.owner !== r.owner).sort((a, b) => dist(a) - dist(b));
  const targets = enemies.filter(e => dist(e) <= rangeAt(r, state.map) && isTargetInFiringLine(r, e.x, e.y) && canStrike(r, e));
  const nearest = enemies[0];
  return `${r.id} (${UNITS[r.type].label}) at ${r.x}:${r.y} facing ${r.facing}, ${r.men} men, ${r.mp} MP` +
    (targets.length ? ` · can engage now: ${targets.slice(0, 4).map(e => e.id).join(', ')}` : ' · no enemy in range and arc') +
    (nearest ? ` · nearest enemy ${nearest.id} at ${nearest.x}:${nearest.y} (${dist(nearest)} away)` : '');
};

// -- Battle statistics -------------------------------------------------------------

const openingTally = (regiments: Regiment[], owner: number): SideTally => {
  const mine = regiments.filter(r => r.owner === owner);
  return {
    startRegiments: mine.length,
    startMen: mine.reduce((a, r) => a + r.men, 0),
    raised: 0, raisedMen: 0, supplySpent: 0, supplyEarned: 0,
    attacks: 0, charges: 0, capturePointTurns: 0, ordersRejected: 0,
  };
};

/** Adds to a side's counts, e.g. bumpTally(tally, 1, { attacks: 1 }). */
export const bumpTally = (
  tally: GameState['tally'],
  player: number,
  add: Partial<Record<keyof SideTally, number>>,
): GameState['tally'] => {
  const side = { ...tally[player] };
  for (const [k, v] of Object.entries(add)) side[k as keyof SideTally] += v ?? 0;
  return { ...tally, [player]: side };
};

/** Both armies' men and regiments, as recorded after each turn. */
export const snapshot = (state: Pick<GameState, 'regiments'>, turn: number, player: number): TurnSnapshot => {
  const side = (p: number) => state.regiments.filter(r => r.owner === p);
  return {
    turn,
    player,
    men: { 1: side(1).reduce((a, r) => a + r.men, 0), 2: side(2).reduce((a, r) => a + r.men, 0) },
    regiments: { 1: side(1).length, 2: side(2).length },
  };
};

/** A side's standing and losses so far, worked out from its tally and the regiments on the field. */
export const sideStats = (state: Pick<GameState, 'regiments' | 'tally'>, player: number) => {
  const t = state.tally[player];
  const mine = state.regiments.filter(r => r.owner === player);
  const men = mine.reduce((a, r) => a + r.men, 0);
  const lostMen = t.startMen + t.raisedMen - men;
  const enemy = state.tally[3 - player];
  const enemyMen = state.regiments.filter(r => r.owner === 3 - player).reduce((a, r) => a + r.men, 0);
  return {
    ...t,
    regiments: mine.length,
    men,
    lostRegiments: t.startRegiments + t.raised - mine.length,
    lostMen,
    inflicted: enemy.startMen + enemy.raisedMen - enemyMen,
  };
};

export type VictoryReason = 'capture_point' | 'command_center' | 'annihilation';

/** How the winner won: holding the Capture Point, taking the enemy Command Center, or destroying every regiment. */
export const victoryReason = (state: Pick<GameState, 'winner' | 'regiments' | 'capturePointOwner' | 'capturePointTurns'>): VictoryReason | null => {
  if (!state.winner) return null;
  if (!state.regiments.some(r => r.owner !== state.winner)) return 'annihilation';
  if (state.capturePointOwner === state.winner && state.capturePointTurns >= 5) return 'capture_point';
  return 'command_center';
};

/** Whether two regiments stand on tiles that touch, corners included. */
const isBeside = (a: Pick<Regiment, 'x' | 'y'>, b: Pick<Regiment, 'x' | 'y'>) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) === 1;

/**
 * Whether an attack from (x, y) hits a regiment in the flank. Its front is the 90° cone
 * ahead of its facing (facing north: a smaller y, and no more columns to the side than
 * rows ahead); an attack from anywhere else, the side or the rear, is a flank attack.
 */
export const isFlankAttack = (defender: Pick<Regiment, 'x' | 'y' | 'facing'>, x: number, y: number) => {
  const dx = x - defender.x, dy = y - defender.y;
  const [ahead, aside] =
    defender.facing === 'north' ? [-dy, dx] :
    defender.facing === 'south' ? [dy, dx] :
    defender.facing === 'east' ? [dx, dy] : [-dx, dy];
  return !(ahead > 0 && Math.abs(aside) <= ahead);
};

/** Whether one regiment has a way to hurt another at all: horse that fights with cold steel cannot ride out to a boat. */
export const canStrike = (attacker: Pick<Regiment, 'type'>, defender: Pick<Regiment, 'type'>) => !(isShockCavalry(attacker) && isAfloat(defender));

/**
 * Infantry of the line of battle, and others that fight formed, attacking an adjacent enemy
 * close with the bayonet instead of firing a volley. A square holds its ground and fires, and
 * at a boat they can only fire.
 */
export const isBayonetCharge = (attacker: Pick<Regiment, 'type' | 'isBoxFormation' | 'x' | 'y'>, defender: Pick<Regiment, 'type' | 'x' | 'y'>) =>
  charges(attacker) && !attacker.isBoxFormation && !isAfloat(defender) && isBeside(attacker, defender);

/** Shock of a bayonet charge: the charging side hits harder and the side receiving it replies weaker. */
export const BAYONET_CHARGE_BONUS = 1.2;
export const BAYONET_REPLY_FACTOR = 0.9;

/** Grenadiers throw hand grenades into the enemy as they charge; this takes the place of the bayonet's bonus. */
export const GRENADE_BONUS = 2;

/** Line infantry and Landwehr hit this much harder with Volunteer Jäger on a tile next to them. */
export const JAEGER_AID = 1.15;

/** Whether a regiment has its army's Volunteer Jäger beside it to sharpen its blows; two of them help no more than one. */
export const hasJaegerAid = (r: Pick<Regiment, 'type' | 'owner' | 'x' | 'y'>, regiments: Regiment[]) =>
  (r.type === 'line_infantry' || r.type === 'landwehr') &&
  regiments.some(o => o.type === 'volunteer_jaeger' && o.owner === r.owner && o.men > 0 && isBeside(o, r));

/** Whether a regiment escorts others or has such an escort beside it, so that nobody can take it in the flank. */
export const isEscorted = (r: Pick<Regiment, 'type' | 'owner' | 'x' | 'y'>, regiments: Regiment[]) =>
  !!UNITS[r.type].escorts || regiments.some(o => UNITS[o.type].escorts && o.owner === r.owner && o.men > 0 && isBeside(o, r));

/** Whether a regiment attacks out of hiding from where it stands, so that nobody can hit it back. */
export const inAmbush = (r: Pick<Regiment, 'type' | 'x' | 'y'>, map: Tile[][]) => !!UNITS[r.type].ground?.[map[r.y][r.x].terrain]?.ambush;

/**
 * `melee` marks the two halves of a bayonet charge: 'charge' for the charging
 * regiment's blow ('grenades' if it is made by grenadiers) and 'reply' for the defender
 * fighting back. In a melee neither side is protected by earthworks or palisades, save those
 * who hold their works against a charge, and from grenades no cover protects at all. `aided`
 * is for an attacker with Volunteer Jäger beside it (see `hasJaegerAid`), `escorted` for a
 * defender that cannot be flanked (see `isEscorted`).
 */
export const calculateDamage = (
  attacker: Regiment, defender: Regiment, defenderTerrain: Tile['terrain'], melee?: 'charge' | 'grenades' | 'reply', aided = false, escorted = false,
): number => {
  const dist = Math.max(Math.abs(attacker.x - defender.x), Math.abs(attacker.y - defender.y));
  let terrainBonus = getTerrainDefenseBonus(defenderTerrain, defender);
  
  // Buildings bonus only for infantry
  if (defenderTerrain === 'buildings' && !isInfantry(defender)) {
    terrainBonus = 0;
  }
  // Grenades reach men behind walls, trees and banks.
  const own = UNITS[attacker.type], theirs = UNITS[defender.type];
  if (melee === 'grenades' || (own.scalesHeights && defenderTerrain !== 'forest')) terrainBonus = Math.min(0, terrainBonus);

  const baseDefense = defender.defense;
  const behindWorks = defender.isEntrenched && !own.stormsWorks && (!melee || (melee === 'charge' && !!theirs.holdsWorks));
  const entrenchBonus = behindWorks ? 0.6 : 0;
  const palisadeBonus = defender.isPalisaded && !melee ? 0.7 : 0;
  
  // Flanking damage: an attack from the side or the rear. A square has no flank.
  let flankingBonus = 1.0;
  if (!defender.isBoxFormation && !escorted && isFlankAttack(defender, attacker.x, attacker.y)) {
    if (isShockCavalry(attacker) && isHeavyInfantry(defender)) {
      flankingBonus = 2.0; // Hussars, lancers and Cossacks do double damage to the flanks of a line
    } else {
      flankingBonus = 1.5;
    }
  }

  // Some do more harm to certain arms: hussars are devastating against skirmishers in the open.
  let bonus = (own.against?.[theirs.arm] ?? 1) * flankingBonus;
  if (isArtillery(attacker)) {
    if (own.canister) {
      if (dist <= own.canister.range) bonus *= own.canister.bonus;
    } else if (dist <= 1) bonus = 0.3; // Artillery vs close range penalty
    
    if (defender.isEntrenched && !melee) {
      bonus *= 0.5; // Artillery less effective vs entrenched
    }
    if (defender.isBoxFormation) {
      bonus *= 2; // A packed infantry square is a perfect artillery target
    }
  }

  // Box formation: horses will not ride into a hedge of bayonets, but only one
  // face of the square can fire at anything that is not cavalry. A lance outreaches the bayonets.
  if (defender.isBoxFormation && isCavalry(attacker) && !own.breaksSquares) {
    bonus *= 0.25;
  }
  if (attacker.isBoxFormation && !isCavalry(defender)) {
    bonus *= 0.5;
  }

  // Some are hard to hurt in one way: from the next tile, or by artillery.
  if (dist <= 1) bonus *= theirs.fromAdjacent ?? 1;
  if (isArtillery(attacker)) bonus *= theirs.fromArtillery ?? 1;

  if (melee === 'charge') bonus *= BAYONET_CHARGE_BONUS;
  if (melee === 'grenades') bonus *= GRENADE_BONUS;
  if (melee === 'reply') bonus *= BAYONET_REPLY_FACTOR;
  if (aided) bonus *= JAEGER_AID;

  const attack = dist <= 1 && own.melee || attacker.attack;

  const effectiveDefense = Math.min(baseDefense + terrainBonus + entrenchBonus + palisadeBonus, 0.95);
  // Most strike with the men they have left; the steadfast do not weaken until many are gone.
  const strength = own.steadfast ? Math.min(attacker.maxMen, attacker.men / own.steadfast) : attacker.men;
  const rawDamage = (strength * attack * bonus) * (1 - effectiveDefense);
  const variance = own.spread ? Math.random() * own.spread : 0.9 + Math.random() * 0.2;
  return Math.floor(rawDamage * variance);
};

/** How an attack went: the men each side lost, and what kind of fight it was. */
export interface Fight {
  damage: number;
  counterDamage: number;
  bayonet: boolean;
  grenades: boolean;
  /** Of the damage, the men who surrendered. */
  prisoners?: number;
  /** The attacker struck from hiding, so nobody hit back. */
  ambush?: boolean;
}

/**
 * Resolves one engagement: the attacker's damage and the defender's return
 * fire, after the special rules for bayonet charges, skirmishers, charging horse,
 * squares and each army's own regiments. `regiments` is everyone on the field, for the
 * help of those standing by.
 * Shared by click-to-attack and the `eg` command so they can never disagree.
 */
export const resolveAttack = (attacker: Regiment, defender: Regiment, map: Tile[][], regiments: Regiment[]): Fight => {
  const attackerAided = hasJaegerAid(attacker, regiments), defenderAided = hasJaegerAid(defender, regiments);
  const attackerEscorted = isEscorted(attacker, regiments), defenderEscorted = isEscorted(defender, regiments);
  const ambush = inAmbush(attacker, map);
  if (isBayonetCharge(attacker, defender)) {
    // Hand to hand: the defender always fights back, but a regiment caught in
    // the flank or rear (a square has none) fights back at half strength.
    const caughtInFlank = !defender.isBoxFormation && !defenderEscorted && isFlankAttack(defender, attacker.x, attacker.y);
    const grenades = !!UNITS[attacker.type].grenades;
    const damage = Math.min(defender.men, calculateDamage(attacker, defender, map[defender.y][defender.x].terrain, grenades ? 'grenades' : 'charge', attackerAided, defenderEscorted));
    // Grenades burst before the lines meet, so only the men still standing fight back.
    const standing = grenades ? { ...defender, men: defender.men - damage } : defender;
    const reply = calculateDamage(standing, attacker, map[attacker.y][attacker.x].terrain, 'reply', defenderAided, attackerEscorted);
    return {
      damage,
      counterDamage: ambush ? 0 : Math.floor(Math.min(attacker.men, caughtInFlank ? reply * 0.5 : reply)),
      bayonet: true,
      grenades,
      ...(ambush && { ambush }),
    };
  }

  const damage = calculateDamage(attacker, defender, map[defender.y][defender.x].terrain, undefined, attackerAided, defenderEscorted);
  const dist = Math.max(Math.abs(attacker.x - defender.x), Math.abs(attacker.y - defender.y));
  let counterDamage = (rangeAt(defender, map) >= dist && isTargetInFiringLine(defender, attacker.x, attacker.y) && canStrike(defender, attacker))
    ? calculateDamage(defender, attacker, map[attacker.y][attacker.x].terrain, undefined, defenderAided, attackerEscorted)
    : 0;

  // Skirmishers (light infantry, Volunteer Jäger and chasseurs) harass heavy infantry without
  // taking return fire, except that a square always answers cavalry.
  const mounted = UNITS[attacker.type].arm === 'mounted', squareVsCavalry = defender.isBoxFormation && mounted;
  if (ambush || ((isLightInfantry(attacker) || mounted) && isHeavyInfantry(defender) && !squareVsCavalry)) {
    counterDamage = 0;
  }

  // Hussars and most other charging horse are fast and hard to hit, but not when riding at a square.
  const { headlong, takesPrisoners } = UNITS[attacker.type];
  if (isShockCavalry(attacker) && !defender.isBoxFormation && !headlong) {
    counterDamage = Math.floor(counterDamage * 0.4); // Take 60% less return fire when attacking
  }

  // Broken foot lays down its arms to some: everyone still standing is lost to its army.
  const left = defender.men - Math.floor(Math.min(defender.men, damage));
  const prisoners = takesPrisoners && isInfantry(defender) && left < defender.maxMen * takesPrisoners ? left : 0;

  return {
    damage: prisoners ? defender.men : Math.floor(Math.min(defender.men, damage)),
    counterDamage: Math.floor(Math.min(attacker.men, counterDamage)),
    bayonet: false,
    grenades: false,
    ...(prisoners && { prisoners }),
    ...(ambush && { ambush }),
  };
};

/** What the victor's army gains when a battery is destroyed: supply, if its victor is one that brings the guns in. */
const gunPrize = (victor: Regiment, beaten: Regiment, losses: number) =>
  losses >= beaten.men && isArtillery(beaten) ? UNITS[victor.type].gunPrize ?? 0 : 0;

/** The batteries that change hands in a fight, and what their captors gain. */
const gunsTaken = (attacker: Regiment, defender: Regiment, fight: Fight) =>
  ([[attacker, defender, fight.damage], [defender, attacker, fight.counterDamage]] as const)
    .map(([victor, beaten, losses]) => ({ victor, beaten, prize: gunPrize(victor, beaten, losses) })).filter(g => g.prize);

/** What the special rules are doing for a regiment where it stands now, for its panel and for the AI generals. */
export const advantages = (state: Pick<GameState, 'map' | 'regiments'>, r: Regiment): string[] => {
  const { attacks, escorts, raids } = UNITS[r.type], range = rangeAt(r, state.map), found: string[] = [];
  if (range > r.range) found.push(`Shoots ${range} tiles from here`);
  if (inAmbush(r, state.map)) found.push('Hidden for an ambush');
  if (attacks && r.attacksMade && !r.hasAttacked) found.push('May attack again');
  if (!escorts && isEscorted(r, state.regiments)) found.push('Escorted: has no flank');
  const loot = raids ? state.map.flat().filter(t => raiderOf(t, state.regiments) === r).reduce((sum, t) => sum + incomeFrom(t), 0) : 0;
  if (loot) found.push(`Takes ${loot} enemy supply a turn`);
  return found;
};

/** What else there is to report of a fight, for the logs: captured guns, prisoners, an ambush. */
export const fightNotes = (attacker: Regiment, defender: Regiment, fight: Fight): string[] => {
  const notes: string[] = [];
  if (fight.ambush) notes.push(`[${attacker.id}] struck from ambush: nobody could hit back.`);
  if (fight.prisoners) notes.push(`[${defender.id}] laid down its arms: ${fight.prisoners} men taken prisoner!`);
  for (const { victor, beaten, prize } of gunsTaken(attacker, defender, fight)) notes.push(`[${victor.id}] captured the guns of [${beaten.id}]: +${prize} supply for Player ${victor.owner}!`);
  return notes;
};

/** A fight as both views of the field play it: the attack, what it costs each side, and a word for whatever is out of the ordinary. */
export const fightEvents = (attacker: Regiment, defender: Regiment, fight: Fight): Omit<GameAnimation, 'id' | 'timestamp'>[] => {
  const at = (r: Regiment) => ({ fromX: r.x, fromY: r.y });
  const { damage, counterDamage, bayonet, grenades, prisoners, ambush } = fight;
  const events: Omit<GameAnimation, 'id' | 'timestamp'>[] = [
    { type: 'attack', ...at(attacker), toX: defender.x, toY: defender.y, unitType: attacker.type, bayonet, grenades },
    { type: 'damage', ...at(defender), damage },
  ];
  if (counterDamage > 0) events.push({ type: 'damage', ...at(attacker), damage: counterDamage });
  if (ambush) events.push({ type: 'notice', ...at(attacker), text: 'Ambush' });
  if (prisoners) events.push({ type: 'notice', ...at(defender), text: `${prisoners} prisoners`, captured: prisoners });
  for (const { victor, beaten, prize } of gunsTaken(attacker, defender, fight)) {
    events.push({ type: 'notice', ...at(beaten), text: 'Guns captured', captured: 0 }, { type: 'notice', ...at(victor), toX: beaten.x, toY: beaten.y, text: `+${prize} supply` });
  }
  return events;
};

/**
 * The field once an attack is over: both sides' losses taken off, the attacker's movement point and
 * its attack for this turn spent, captured guns paid for, and the battle won if an army has nobody
 * left. Clicks and the `eg` command both go through here.
 */
export const applyAttack = (state: GameState, attackerId: string, defenderId: string, fight: Fight): GameState => {
  const attacker = state.regiments.find(r => r.id === attackerId), defender = state.regiments.find(r => r.id === defenderId);
  if (!attacker || !defender) return state;
  const regiments = state.regiments.map(r => {
    if (r === defender) return { ...r, men: Math.max(0, r.men - fight.damage) };
    if (r !== attacker) return r;
    const { attacks } = UNITS[r.type], made = (r.attacksMade ?? 0) + 1;
    return {
      ...r, men: Math.max(0, r.men - fight.counterDamage), mp: Math.max(0, r.mp - 1),
      hasAttacked: made >= (attacks ?? 1), ...(attacks && { attacksMade: made }),
    };
  }).filter(r => r.men > 0);
  const beaten = [1, 2].find(p => !regiments.some(r => r.owner === p));
  let supply = state.supply, tally = bumpTally(state.tally, attacker.owner, { attacks: 1, charges: fight.bayonet ? 1 : 0 });
  for (const { victor: { owner }, prize } of gunsTaken(attacker, defender, fight)) {
    supply = { ...supply, [owner]: supply[owner] + prize };
    tally = bumpTally(tally, owner, { supplyEarned: prize });
  }
  return { ...state, regiments, supply, winner: beaten ? 3 - beaten : state.winner, tally };
};

export const isTargetInFiringLine = (attacker: Regiment, targetX: number, targetY: number): boolean => {
  if (attacker.isPalisaded) {
    const dx = targetX - attacker.x;
    const dy = targetY - attacker.y;
    
    switch (attacker.facing) {
      case 'north': return dy < 0 && Math.abs(dx) <= Math.abs(dy);
      case 'south': return dy > 0 && Math.abs(dx) <= Math.abs(dy);
      case 'east': return dx > 0 && Math.abs(dy) <= Math.abs(dx);
      case 'west': return dx < 0 && Math.abs(dy) <= Math.abs(dx);
    }
  }

  if (!isHeavyInfantry(attacker) || attacker.isBoxFormation) return true; // Other units and Box have 360 firing

  const dx = targetX - attacker.x;
  const dy = targetY - attacker.y;

  switch (attacker.facing) {
    case 'north': return dy < 0 && Math.abs(dx) <= 1;
    case 'south': return dy > 0 && Math.abs(dx) <= 1;
    case 'east': return dx > 0 && Math.abs(dy) <= 1;
    case 'west': return dx < 0 && Math.abs(dy) <= 1;
    default: return false;
  }
};

/**
 * Whether a tile lies in a gap between two enemy regiments of the line, in its row or its
 * column: a gap of one tile, or of two where one of the pair can hold so wide a front.
 * Horse and boats get through under fire; nobody else does.
 */
export const getZoCStatus = (x: number, y: number, movingUnit: Regiment, regiments: Regiment[]) => {
  const enemyRegiments = regiments.filter(r => r.owner !== movingUnit.owner && isHeavyInfantry(r));
  const between = (dx: number, dy: number) => {
    const at = (n: number) => enemyRegiments.find(r => r.x === x + dx * n && r.y === y + dy * n);
    for (const [back, ahead] of [[1, 1], [1, 2], [2, 1]]) {
      const one = at(-back), other = at(ahead);
      if (one && other && back + ahead - 1 <= Math.max(UNITS[one.type].walls ?? 1, UNITS[other.type].walls ?? 1)) return [one, other];
    }
    return null;
  };
  const pair = between(1, 0) ?? between(0, 1);

  if (!pair) return { canPass: true, takesDamage: false };

  if (isCavalry(movingUnit) || isAfloat(movingUnit)) {
    // The two regiments either side fire into the gap as they go through.
    return { canPass: true, takesDamage: true, shooters: pair.map(r => ({ x: r.x, y: r.y })) };
  } else {
    return { canPass: false, takesDamage: false };
  }
};
