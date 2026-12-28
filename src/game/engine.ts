import { Regiment, UnitType, Tile, GameState, Facing, Nation, SideTally, TurnSnapshot, ArmyDoctrine } from './types';
import { DEFAULT_MODELS, DEFAULT_THINKING_LEVEL } from '../ai/models';

const MAP_SIZE = 20;

/**
 * Bump whenever combat, economy or AI rules change, so the leaderboard only compares
 * battles fought under the same rules. 1: reinforcement prices ×3, bayonet charges,
 * flank cones, and the Human vs AI roll call. 2: grenadiers, and the Guard corps.
 * 3: the national regiments and corps, and typed attacks need a movement point.
 * 4: the Prussian and Russian national regiments and corps.
 */
export const RULES_VERSION = 4;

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

/** Id prefixes per unit type, as in the starting regiments (p1-l1, p1-g1, p2-li2, p1-c1, p2-h1, p1-ch1). */
const ID_PREFIX: Record<UnitType, string> = {
  line_infantry: 'l', grenadiers: 'g', light_infantry: 'li', cannon: 'c', hussars: 'h', chasseurs: 'ch',
  lancers: 'la', young_guard: 'yg', marines: 'm', rockets: 'r',
  landwehr: 'lw', volunteer_jaeger: 'vj', cossacks: 'co', position_battery: 'pb',
};

/** What a kind of regiment is called in the panels and logs. */
export const UNIT_LABELS: Record<UnitType, string> = {
  line_infantry: 'line infantry', grenadiers: 'grenadiers', light_infantry: 'light infantry', cannon: 'cannon', hussars: 'hussars', chasseurs: 'chasseurs',
  lancers: 'Polish Lancers', young_guard: 'Young Guard', marines: 'Royal Marines', rockets: 'Rocket Troop',
  landwehr: 'Landwehr', volunteer_jaeger: 'Volunteer Jäger', cossacks: 'Don Cossacks', position_battery: 'Position Battery',
};

/**
 * A short id for a new regiment in the same style as the starting ones (p1-l7),
 * never reusing one a destroyed regiment had.
 */
export const nextRegimentId = (state: Pick<GameState, 'regiments' | 'idCounters'>, owner: number, type: UnitType) => {
  const prefix = `p${owner}-${ID_PREFIX[type]}`;
  const used = Math.max(
    state.idCounters?.[prefix] ?? 0,
    ...state.regiments.map(r => (r.id.startsWith(prefix) ? Number(r.id.slice(prefix.length)) || 0 : 0)),
  );
  return { id: `${prefix}${used + 1}`, idCounters: { ...state.idCounters, [prefix]: used + 1 } };
};

/** Spawn names the CLI accepts, mapped to unit types. */
export const parseUnitType = (input: string): UnitType | null => {
  const t = input.trim().toLowerCase().replace(/ä/g, 'ae').replace(/[\s-]+/g, '_');
  const aliases: Record<string, UnitType> = {
    line: 'line_infantry', line_infantry: 'line_infantry',
    grenadier: 'grenadiers', grenadiers: 'grenadiers', guard: 'grenadiers', guards: 'grenadiers',
    light: 'light_infantry', light_infantry: 'light_infantry',
    cannon: 'cannon', cannons: 'cannon', artillery: 'cannon',
    hussar: 'hussars', hussars: 'hussars',
    chasseur: 'chasseurs', chasseurs: 'chasseurs',
    lancer: 'lancers', lancers: 'lancers', polish_lancer: 'lancers', polish_lancers: 'lancers',
    young_guard: 'young_guard', young_guards: 'young_guard',
    marine: 'marines', marines: 'marines', royal_marine: 'marines', royal_marines: 'marines',
    rocket: 'rockets', rockets: 'rockets', rocket_troop: 'rockets',
    landwehr: 'landwehr',
    volunteer_jaeger: 'volunteer_jaeger', volunteer_jaegers: 'volunteer_jaeger', volunteer_jager: 'volunteer_jaeger', volunteer_jagers: 'volunteer_jaeger',
    volunteer: 'volunteer_jaeger', volunteers: 'volunteer_jaeger', jaeger: 'volunteer_jaeger', jaegers: 'volunteer_jaeger', jager: 'volunteer_jaeger', jagers: 'volunteer_jaeger',
    cossack: 'cossacks', cossacks: 'cossacks', don_cossack: 'cossacks', don_cossacks: 'cossacks',
    position_battery: 'position_battery', position_batteries: 'position_battery', battery: 'position_battery', unicorn: 'position_battery', unicorns: 'position_battery',
  };
  return aliases[t] ?? null;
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

/** The regiments only one army may raise. */
export const NATIONAL_UNITS: { [key in UnitType]?: Nation } = {
  lancers: 'french', young_guard: 'french', marines: 'british', rockets: 'british',
  landwehr: 'prussian', volunteer_jaeger: 'prussian', cossacks: 'russian', position_battery: 'russian',
};

/** Whether an army may raise this kind of regiment. */
export const mayField = (nation: Nation, type: UnitType) => (NATIONAL_UNITS[type] ?? nation) === nation;

/** Regiments in an army's opening line: the kind, and its tile. */
type Deployment = [UnitType, number, number][];

/**
 * The starting armies. Each costs about the same at reinforcement prices (5,040 to 5,160
 * supply), so none is simply stronger. Deployments are Player 1's (the south); Player 2's
 * mirror them. Combined arms is the original army, deployed exactly as before. Only the
 * National corps differs between armies, and only those with regiments of their own have one:
 * `armyOf` picks the right one and `doctrinesFor` lists what an army may choose.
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

/** "6 line · 2 light · 2 guns · 2 hussars · 1 chasseurs" for a doctrine's starting army. */
export const doctrineSummary = (doctrine: ArmyDoctrine, nation: Nation) => {
  const { deploy } = armyOf(doctrine, nation);
  const count = (t: UnitType) => deploy.filter(([u]) => u === t).length;
  const parts: [UnitType, string, string][] = [
    ['marines', 'marines', 'marines'], ['rockets', 'rocket troop', 'rocket troops'], ['lancers', 'lancers', 'lancers'], ['young_guard', 'Young Guard', 'Young Guard'],
    ['landwehr', 'Landwehr', 'Landwehr'], ['volunteer_jaeger', 'Volunteer Jäger', 'Volunteer Jäger'], ['cossacks', 'Cossacks', 'Cossacks'], ['position_battery', 'position battery', 'position batteries'],
    ['grenadiers', 'grenadier', 'grenadiers'], ['line_infantry', 'line', 'line'], ['light_infantry', 'light', 'light'], ['cannon', 'gun', 'guns'],
    ['hussars', 'hussar', 'hussars'], ['chasseurs', 'chasseur', 'chasseurs'],
  ];
  return parts.filter(([t]) => count(t)).map(([t, one, many]) => `${count(t)} ${count(t) === 1 ? one : many}`).join(' · ');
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

/** What each army calls its regiments, taken in turn as they are numbered. */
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
    cannon: ["Feldartillerie", "Kavallerieartillerie"],
    hussars: ["Husaren Hessen-Homburg", "Husaren Liechtenstein"],
    chasseurs: ["Chevauxlegers O'Reilly", "Chevauxlegers Klenau"],
  },
  // The Duchy's first three legions were raised at Warsaw, Kalisz and Poznań.
  polish: {
    line_infantry: ["Piechota Warszawska", "Piechota Kaliska", "Piechota Poznańska"],
    grenadiers: ["Grenadierzy"],
    light_infantry: ["Woltyżerowie"],
    cannon: ["Artyleria Piesza", "Artyleria Konna"],
    hussars: ["Huzarzy"],
    chasseurs: ["Strzelcy Konni"],
  },
  spanish: {
    line_infantry: ["Infantería del Rey", "Infantería de Zamora", "Infantería de África", "Infantería de la Corona"],
    grenadiers: ["Granaderos Provinciales"],
    light_infantry: ["Voluntarios de Cataluña", "Voluntarios de Aragón"],
    cannon: ["Real Artillería", "Artillería a Caballo"],
    hussars: ["Húsares de María Luisa"],
    chasseurs: ["Dragones del Rey", "Dragones de Almansa"],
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
  },
  // Murat's line regiments by number: eight had names as well.
  neapolitan: {
    line_infantry: [
      "Fanteria del Re", "Fanteria della Regina", "Fanteria Real Principe", "Fanteria Real Sannita", "Fanteria Real Calabria", "Fanteria di Napoli",
      "Fanteria Real Africano", "Fanteria Principe Luciano", "Fanteria di Linea", "Fanteria di Linea", "Fanteria di Linea", "Fanteria di Linea",
    ],
    grenadiers: ["Granatieri della Guardia"],
    light_infantry: ["Fanteria Leggera"],
    cannon: ["Artiglieria a Piedi", "Artiglieria a Cavallo"],
    hussars: ["Veliti a Cavallo", "Ussari della Guardia"],
    chasseurs: ["Cavalleggeri"],
  },
};

const generateRegimentName = (type: UnitType, nation: Nation, index: number): string => {
  const names = REGIMENT_NAMES[nation][type] ?? [UNIT_LABELS[type]];
  return `${getOrdinal(index + 1)} ${names[index % names.length]}`;
};

const generateStandardColor = (rand: () => number = Math.random) => {
  const colors = ["#b22222", "#4682b4", "#556b2f", "#daa520", "#4b0082", "#2f4f4f", "#8b4513", "#2e8b57"];
  return colors[Math.floor(rand() * colors.length)];
};

/** Regiments known by a colour of their own: the marines' royal blue, the lancers' crimson, and the Don Cossacks' blue. */
const STANDARDS: { [key in UnitType]?: string } = { marines: '#2b4a9a', lancers: '#a02045', cossacks: '#33508f' };

/**
 * Supply cost of a reinforcement: deliberately steep, so generals fight with the army they
 * have. On +50 base income a side can afford a new line regiment about every six turns.
 */
export const UNIT_COSTS: { [key in UnitType]: number } = {
  line_infantry: 300,
  grenadiers: 750,
  light_infantry: 360,
  cannon: 600,
  hussars: 450,
  chasseurs: 540,
  lancers: 600,
  young_guard: 480,
  marines: 360,
  rockets: 540,
  landwehr: 240,
  volunteer_jaeger: 390,
  cossacks: 330,
  position_battery: 750,
};

/** How many regiments of a kind an army may have in the field at once; any number if not listed. */
export const UNIT_LIMITS: { [key in UnitType]?: number } = {
  grenadiers: 3, lancers: 2, young_guard: 3, marines: 2, rockets: 1, volunteer_jaeger: 2, cossacks: 4, position_battery: 2,
};

/** The kinds of regiment an army may raise, in the order the panels list them. */
export const unitTypesFor = (nation: Nation) => (Object.keys(UNIT_COSTS) as UnitType[]).filter(t => mayField(nation, t));

/** Whether a player already has as many regiments of this kind in the field as an army may. */
export const atUnitLimit = (regiments: Regiment[], owner: number, type: UnitType) =>
  regiments.filter(r => r.owner === owner && r.type === type).length >= (UNIT_LIMITS[type] ?? Infinity);

export const SUPPLY_PER_TURN = 50;
export const SUPPLY_NODE_BONUS = 25;

/** Don Cossacks may not arrive this close to an enemy regiment, nor in this many rows on the enemy's side of the map. */
export const COSSACK_ARRIVAL = { clearOf: 3, homeRows: 4 };

/** The rule in words, for a player who picked a tile that will not do. */
export const COSSACK_ARRIVAL_RULE =
  `They need an empty tile on the left or right edge of the map (x 0 or ${MAP_SIZE - 1}) or beside your Command Center: not a river or a hill, not in the enemy's ${COSSACK_ARRIVAL.homeRows} home rows, and more than ${COSSACK_ARRIVAL.clearOf} tiles from every enemy regiment.`;

/** Whether a kind of regiment may arrive elsewhere than beside its Command Center. */
export const choosesArrival = (type: UnitType) => type === 'cossacks';

/**
 * The tiles where a reinforcement may arrive, best first: the empty ones beside its army's
 * Command Center, and for Don Cossacks also those along the left and right edges of the map.
 * No one arrives in a river or on a hill.
 */
export const arrivalTiles = (state: Pick<GameState, 'map' | 'regiments'>, owner: number, type: UnitType): { x: number; y: number }[] => {
  const { map, regiments } = state;
  const free = (x: number, y: number) => {
    const terrain = map[y]?.[x]?.terrain;
    return !!terrain && terrain !== 'river' && terrain !== 'mountain' && !regiments.some(r => r.x === x && r.y === y);
  };
  const tiles: { x: number; y: number }[] = [];
  const cc = map.flat().find(t => t.terrain === 'command_center' && t.owner === owner);
  if (cc) for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    if (free(cc.x + dx, cc.y + dy)) tiles.push({ x: cc.x + dx, y: cc.y + dy });
  }
  if (choosesArrival(type)) for (let y = 0; y < MAP_SIZE; y++) for (const x of [0, MAP_SIZE - 1]) {
    // Player 1's enemy lives in the north, Player 2's in the south.
    const fromEnemyEdge = owner === 1 ? y : MAP_SIZE - 1 - y;
    if (fromEnemyEdge < COSSACK_ARRIVAL.homeRows || !free(x, y)) continue;
    if (regiments.some(r => r.owner !== owner && Math.max(Math.abs(r.x - x), Math.abs(r.y - y)) <= COSSACK_ARRIVAL.clearOf)) continue;
    tiles.push({ x, y });
  }
  return tiles;
};

/** The tiles where Don Cossacks may arrive, in words: "x=0 y=8-16, …, or beside the Command Center: 9:18, …". */
export const describeArrivals = (state: Pick<GameState, 'map' | 'regiments'>, owner: number, type: UnitType): string => {
  const tiles = arrivalTiles(state, owner, type), edge = (t: { x: number }) => t.x === 0 || t.x === MAP_SIZE - 1;
  const ranges = [0, MAP_SIZE - 1].map(x => {
    const runs: number[][] = [];
    for (const t of tiles.filter(t => t.x === x).sort((a, b) => a.y - b.y)) {
      const last = runs[runs.length - 1];
      if (last && last[1] === t.y - 1) last[1] = t.y; else runs.push([t.y, t.y]);
    }
    return runs.length ? `x=${x} y=${runs.map(([a, b]) => (a === b ? a : `${a}-${b}`)).join(',')}` : '';
  }).filter(Boolean);
  const near = tiles.filter(t => !edge(t)).map(t => `${t.x}:${t.y}`);
  return [ranges.join('; ') || 'no edge tile is open', near.length ? `or beside your Command Center: ${near.join(', ')}` : ''].filter(Boolean).join('; ');
};

/** Why a player cannot call up this kind of regiment now, or null if they can. */
export const reinforcementProblem = (state: Pick<GameState, 'map' | 'regiments' | 'supply' | 'nations'>, owner: number, type: UnitType): string | null => {
  const label = UNIT_LABELS[type], limit = UNIT_LIMITS[type];
  if (!mayField(nationOf(state, owner), type)) return `Only the ${NATIONS[NATIONAL_UNITS[type]!].adjective} army can raise ${label}.`;
  if (state.supply[owner] < UNIT_COSTS[type]) return `Insufficient supply for ${label}. Need ${UNIT_COSTS[type]}, have ${state.supply[owner]}.`;
  if (atUnitLimit(state.regiments, owner, type)) return `No more ${label} to call on: an army may field ${limit === 1 ? 'only one' : `at most ${limit}`} at once.`;
  if (!arrivalTiles(state, owner, type).length) return 'No space around the Command Center for reinforcements.';
  return null;
};

/**
 * Calls up a reinforcement for the player whose turn it is: beside the Command Center, or at
 * `at` for those that choose. Shared by the buttons and the `spawn` command.
 */
export const raiseRegiment = (state: GameState, type: UnitType, at?: { x: number; y: number }): { error: string } | { state: GameState; regiment: Regiment } => {
  const owner = state.currentPlayer;
  const problem = reinforcementProblem(state, owner, type);
  if (problem) return { error: problem };
  if (at && !choosesArrival(type)) return { error: `Only ${UNIT_LABELS.cossacks} choose where they arrive; ${UNIT_LABELS[type]} arrive beside the Command Center.` };
  const tiles = arrivalTiles(state, owner, type);
  const tile = at ? tiles.find(t => t.x === at.x && t.y === at.y) : tiles[0];
  if (!tile) return { error: `${UNIT_LABELS[type]} cannot arrive at ${at!.x}:${at!.y}. ${COSSACK_ARRIVAL_RULE}` };

  const cost = UNIT_COSTS[type];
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
  const stats = {
    line_infantry: { maxMen: 1000, attack: 0.18, defense: 0.12, maxMp: 3, range: 2 },
    grenadiers: { maxMen: 800, attack: 0.24, defense: 0.2, maxMp: 3, range: 2 },
    light_infantry: { maxMen: 600, attack: 0.14, defense: 0.06, maxMp: 4, range: 3 },
    cannon: { maxMen: 150, attack: 0.35, defense: 0.02, maxMp: 2, range: 8 },
    hussars: { maxMen: 400, attack: 0.35, defense: 0.05, maxMp: 6, range: 1 },
    chasseurs: { maxMen: 400, attack: 0.12, defense: 0.05, maxMp: 6, range: 3 },
    lancers: { maxMen: 400, attack: 0.36, defense: 0.08, maxMp: 6, range: 1 },
    young_guard: { maxMen: 700, attack: 0.18, defense: 0.1, maxMp: 4, range: 2 },
    marines: { maxMen: 900, attack: 0.18, defense: 0.12, maxMp: 3, range: 2 },
    rockets: { maxMen: 150, attack: 0.4, defense: 0.02, maxMp: 4, range: 5 },
    landwehr: { maxMen: 850, attack: 0.12, defense: 0.06, maxMp: 3, range: 2 },
    volunteer_jaeger: { maxMen: 500, attack: 0.17, defense: 0.06, maxMp: 4, range: 3 },
    cossacks: { maxMen: 400, attack: 0.22, defense: 0.03, maxMp: 7, range: 1 },
    position_battery: { maxMen: 240, attack: 0.33, defense: 0.04, maxMp: 1, range: 8 },
  }[type];

  return {
    id,
    name: generateRegimentName(type, nation, index),
    type,
    owner,
    standardColor: STANDARDS[type] ?? generateStandardColor(),
    x,
    y,
    facing,
    men: stats.maxMen,
    maxMen: stats.maxMen,
    attack: stats.attack,
    defense: stats.defense,
    mp: stats.maxMp,
    maxMp: stats.maxMp,
    range: stats.range,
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

export const findPath = (
  start: { x: number, y: number },
  end: { x: number, y: number },
  movingUnit: Regiment,
  regiments: Regiment[],
  map: Tile[][]
): { path: { x: number, y: number }[], cost: number } | null => {
  // Simple Dijkstra for shortest path with terrain costs
  const queue: { x: number, y: number, path: { x: number, y: number }[], cost: number }[] = [
    { ...start, path: [], cost: 0 }
  ];
  const visited = new Map<string, number>();
  visited.set(`${start.x},${start.y}`, 0);

  let bestPath: { path: { x: number, y: number }[], cost: number } | null = null;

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

    const neighbors = [
      { x: current.x + 1, y: current.y },
      { x: current.x - 1, y: current.y },
      { x: current.x, y: current.y + 1 },
      { x: current.x, y: current.y - 1 },
    ];

    for (const neighbor of neighbors) {
      if (neighbor.x < 0 || neighbor.x >= map[0].length || neighbor.y < 0 || neighbor.y >= map.length) continue;
      
      // Check if tile is occupied by another unit (except the moving unit itself at the start)
      if (regiments.some(r => r.x === neighbor.x && r.y === neighbor.y && r.id !== movingUnit.id)) continue;

      const tile = map[neighbor.y][neighbor.x];
      const terrainCost = getTerrainMpCost(tile.terrain, movingUnit);
      
      // ZoC check
      const zoc = getZoCStatus(neighbor.x, neighbor.y, movingUnit, regiments);
      if (!zoc.canPass) continue;

      const newCost = current.cost + terrainCost;
      const key = `${neighbor.x},${neighbor.y}`;
      
      if (!visited.has(key) || visited.get(key)! > newCost) {
        visited.set(key, newCost);
        queue.push({
          ...neighbor,
          path: [...current.path, neighbor],
          cost: newCost
        });
      }
    }
  }

  return bestPath;
};

/** Royal Marines wade and fight in a river as if it were open ground. */
const atHomeInWater = (unit?: Pick<Regiment, 'type'> | null) => unit?.type === 'marines';

export const getTerrainDefenseBonus = (terrain: Tile['terrain'], unit?: Pick<Regiment, 'type'> | null): number => {
  if (terrain === 'river' && atHomeInWater(unit)) return 0;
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

/** The movement points a tile costs to enter; `unit` is who is marching, as Royal Marines cross rivers freely. */
export const getTerrainMpCost = (terrain: Tile['terrain'], unit?: Pick<Regiment, 'type'> | null): number => {
  if (terrain === 'river' && atHomeInWater(unit)) return 1;
  switch (terrain) {
    case 'mountain': return 2;
    case 'river': return 3;
    case 'road': return 0.5;
    default: return 1;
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
      return reg(`p${owner}-${ID_PREFIX[type]}${index + 1}`, type, owner, x, owner === 1 ? y : 19 - y, index);
    });
  };
  const regiments: Regiment[] = [...army(2), ...army(1)];
  // The colours come from the map code too, so a rematch looks the same.
  for (const r of regiments) { const c = generateStandardColor(rand); r.standardColor = STANDARDS[r.type] ?? c; }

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
export const describeIdle = (state: Pick<GameState, 'regiments'>, r: Regiment) => {
  const dist = (e: Regiment) => Math.max(Math.abs(e.x - r.x), Math.abs(e.y - r.y));
  const enemies = state.regiments.filter(e => e.owner !== r.owner).sort((a, b) => dist(a) - dist(b));
  const targets = enemies.filter(e => dist(e) <= r.range && isTargetInFiringLine(r, e.x, e.y));
  const nearest = enemies[0];
  return `${r.id} (${UNIT_LABELS[r.type]}) at ${r.x}:${r.y} facing ${r.facing}, ${r.men} men, ${r.mp} MP` +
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

/** Infantry of the line of battle: it fires only ahead, charges, forms squares and walls off the enemy. */
export const isHeavyInfantry = (r: Pick<Regiment, 'type'>) =>
  r.type === 'line_infantry' || r.type === 'grenadiers' || r.type === 'marines' || r.type === 'landwehr';

/** Skirmishers on foot: a formed line cannot hit them back, but horse rides them down. */
export const isLightInfantry = (r: Pick<Regiment, 'type'>) => r.type === 'light_infantry' || r.type === 'volunteer_jaeger';

/** Any regiment that fights on foot with a musket or rifle. */
export const isInfantry = (r: Pick<Regiment, 'type'>) => isHeavyInfantry(r) || isLightInfantry(r) || r.type === 'young_guard';

/** Any regiment of horse: it can ride through a gap in a line, and a square is formed against it. */
export const isCavalry = (r: Pick<Regiment, 'type'>) => isShockCavalry(r) || r.type === 'chasseurs';

/** Horse that charges home with cold steel: devastating on a line's flank, and hard to hit on the way in. */
export const isShockCavalry = (r: Pick<Regiment, 'type'>) => r.type === 'hussars' || r.type === 'lancers' || r.type === 'cossacks';

/** Regiments of guns, which can stand behind palisades. */
export const isGuns = (r: Pick<Regiment, 'type'>) => r.type === 'cannon' || r.type === 'position_battery';

/** Guns and rockets: poor against earthworks, deadly to a packed square. */
export const isArtillery = (r: Pick<Regiment, 'type'>) => isGuns(r) || r.type === 'rockets';

/**
 * Infantry of the line of battle, or the Young Guard, attacking an adjacent enemy close with
 * the bayonet instead of firing a volley. A square holds its ground and fires.
 */
export const isBayonetCharge = (attacker: Pick<Regiment, 'type' | 'isBoxFormation' | 'x' | 'y'>, defender: Pick<Regiment, 'x' | 'y'>) =>
  (isHeavyInfantry(attacker) || attacker.type === 'young_guard') && !attacker.isBoxFormation &&
  Math.max(Math.abs(attacker.x - defender.x), Math.abs(attacker.y - defender.y)) === 1;

/** Shock of a bayonet charge: the charging side hits harder and the side receiving it replies weaker. */
export const BAYONET_CHARGE_BONUS = 1.2;
export const BAYONET_REPLY_FACTOR = 0.9;

/** Grenadiers throw hand grenades into the enemy as they charge; this takes the place of the bayonet's bonus. */
export const GRENADE_BONUS = 2;

/** Rockets fly where they please: each salvo does anything from nothing to this many times its normal damage. */
export const ROCKET_SPREAD = 2.5;

/** The Landwehr shoot badly (attack 0.12), but fight an adjacent enemy with the full strength of the line. */
export const LANDWEHR_MELEE = 0.18;

/** A Position Battery fires canister at anything this close, for this many times its damage. Other artillery is poor at arm's length. */
export const CANISTER = { range: 2, bonus: 2 };

/** Line infantry and Landwehr hit this much harder with Volunteer Jäger on a tile next to them. */
export const JAEGER_AID = 1.15;

/** Whether a regiment has its army's Volunteer Jäger beside it to sharpen its blows; two of them help no more than one. */
export const hasJaegerAid = (r: Pick<Regiment, 'type' | 'owner' | 'x' | 'y'>, regiments: Regiment[]) =>
  (r.type === 'line_infantry' || r.type === 'landwehr') &&
  regiments.some(o => o.type === 'volunteer_jaeger' && o.owner === r.owner && o.men > 0 && Math.max(Math.abs(o.x - r.x), Math.abs(o.y - r.y)) === 1);

/**
 * `melee` marks the two halves of a bayonet charge: 'charge' for the charging
 * regiment's blow ('grenades' if it is made by grenadiers) and 'reply' for the defender
 * fighting back. In a melee neither side is protected by earthworks or palisades, and
 * from grenades no cover protects at all. `aided` is for a regiment with Volunteer Jäger
 * beside it (see `hasJaegerAid`).
 */
export const calculateDamage = (
  attacker: Regiment, defender: Regiment, defenderTerrain: Tile['terrain'], melee?: 'charge' | 'grenades' | 'reply', aided = false,
): number => {
  const dist = Math.max(Math.abs(attacker.x - defender.x), Math.abs(attacker.y - defender.y));
  let terrainBonus = getTerrainDefenseBonus(defenderTerrain, defender);
  
  // Buildings bonus only for infantry
  if (defenderTerrain === 'buildings' && !isInfantry(defender)) {
    terrainBonus = 0;
  }
  // Grenades reach men behind walls, trees and banks.
  if (melee === 'grenades') terrainBonus = Math.min(0, terrainBonus);

  const baseDefense = defender.defense;
  const entrenchBonus = defender.isEntrenched && !melee ? 0.6 : 0;
  const palisadeBonus = defender.isPalisaded && !melee ? 0.7 : 0;
  
  // Flanking damage: an attack from the side or the rear. A square has no flank.
  let flankingBonus = 1.0;
  if (!defender.isBoxFormation && isFlankAttack(defender, attacker.x, attacker.y)) {
    if (isShockCavalry(attacker) && isHeavyInfantry(defender)) {
      flankingBonus = 2.0; // Hussars, lancers and Cossacks do double damage to the flanks of a line
    } else {
      flankingBonus = 1.5;
    }
  }

  // Cavalry vs Light Infantry bonus
  let bonus = 1.0 * flankingBonus;
  if (attacker.type === 'hussars' && isLightInfantry(defender)) {
    bonus = 2.5 * flankingBonus; // Hussars are devastating against skirmishers in the open
  } else if (attacker.type === 'chasseurs' && isLightInfantry(defender)) {
    bonus = 1.5 * flankingBonus;
  }
  if (isArtillery(attacker)) {
    if (attacker.type === 'position_battery') {
      if (dist <= CANISTER.range) bonus *= CANISTER.bonus;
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
  if (defender.isBoxFormation && isCavalry(attacker) && attacker.type !== 'lancers') {
    bonus *= 0.25;
  }
  if (attacker.isBoxFormation && !isCavalry(defender)) {
    bonus *= 0.5;
  }

  if (melee === 'charge') bonus *= BAYONET_CHARGE_BONUS;
  if (melee === 'grenades') bonus *= GRENADE_BONUS;
  if (melee === 'reply') bonus *= BAYONET_REPLY_FACTOR;
  if (aided) bonus *= JAEGER_AID;

  const attack = attacker.type === 'landwehr' && dist <= 1 ? LANDWEHR_MELEE : attacker.attack;

  const effectiveDefense = Math.min(baseDefense + terrainBonus + entrenchBonus + palisadeBonus, 0.95);
  const rawDamage = (attacker.men * attack * bonus) * (1 - effectiveDefense);
  const variance = attacker.type === 'rockets' ? Math.random() * ROCKET_SPREAD : 0.9 + Math.random() * 0.2;
  return Math.floor(rawDamage * variance);
};

/**
 * Resolves one engagement: the attacker's damage and the defender's return
 * fire, after the special rules for bayonet charges, skirmishers, charging horse
 * and squares. `regiments` is everyone on the field, for the help of those standing by.
 * Shared by click-to-attack and the `eg` command so they can never disagree.
 */
export const resolveAttack = (attacker: Regiment, defender: Regiment, map: Tile[][], regiments: Regiment[]) => {
  const attackerAided = hasJaegerAid(attacker, regiments), defenderAided = hasJaegerAid(defender, regiments);
  if (isBayonetCharge(attacker, defender)) {
    // Hand to hand: the defender always fights back, but a regiment caught in
    // the flank or rear (a square has none) fights back at half strength.
    const caughtInFlank = !defender.isBoxFormation && isFlankAttack(defender, attacker.x, attacker.y);
    const grenades = attacker.type === 'grenadiers';
    const damage = Math.min(defender.men, calculateDamage(attacker, defender, map[defender.y][defender.x].terrain, grenades ? 'grenades' : 'charge', attackerAided));
    // Grenades burst before the lines meet, so only the men still standing fight back.
    const standing = grenades ? { ...defender, men: defender.men - damage } : defender;
    const reply = calculateDamage(standing, attacker, map[attacker.y][attacker.x].terrain, 'reply', defenderAided);
    return {
      damage,
      counterDamage: Math.floor(Math.min(attacker.men, caughtInFlank ? reply * 0.5 : reply)),
      bayonet: true,
      grenades,
    };
  }

  const damage = calculateDamage(attacker, defender, map[defender.y][defender.x].terrain, undefined, attackerAided);
  const dist = Math.max(Math.abs(attacker.x - defender.x), Math.abs(attacker.y - defender.y));
  let counterDamage = (defender.range >= dist && isTargetInFiringLine(defender, attacker.x, attacker.y))
    ? calculateDamage(defender, attacker, map[attacker.y][attacker.x].terrain, undefined, defenderAided)
    : 0;

  // Skirmishers (light infantry, Volunteer Jäger and chasseurs) harass heavy infantry without
  // taking return fire, except that a square always answers cavalry.
  const squareVsCavalry = defender.isBoxFormation && attacker.type === 'chasseurs';
  if ((isLightInfantry(attacker) || attacker.type === 'chasseurs') && isHeavyInfantry(defender) && !squareVsCavalry) {
    counterDamage = 0;
  }

  // Hussars, lancers and Cossacks are fast and hard to hit during a charge, but not when riding at a square.
  if (isShockCavalry(attacker) && !defender.isBoxFormation) {
    counterDamage = Math.floor(counterDamage * 0.4); // Take 60% less return fire when attacking
  }

  return {
    damage: Math.floor(Math.min(defender.men, damage)),
    counterDamage: Math.floor(Math.min(attacker.men, counterDamage)),
    bayonet: false,
    grenades: false,
  };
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

export const getZoCStatus = (x: number, y: number, movingUnit: Regiment, regiments: Regiment[]) => {
  const enemyRegiments = regiments.filter(r => r.owner !== movingUnit.owner && isHeavyInfantry(r));
  
  // Check horizontal gap
  const left = enemyRegiments.find(r => r.x === x - 1 && r.y === y);
  const right = enemyRegiments.find(r => r.x === x + 1 && r.y === y);
  
  // Check vertical gap
  const top = enemyRegiments.find(r => r.x === x && r.y === y - 1);
  const bottom = enemyRegiments.find(r => r.x === x && r.y === y + 1);

  const pair = left && right ? [left, right] : top && bottom ? [top, bottom] : null;

  if (!pair) return { canPass: true, takesDamage: false };

  if (isCavalry(movingUnit)) {
    // The two regiments either side fire into the gap as the horsemen ride through.
    return { canPass: true, takesDamage: true, shooters: pair.map(r => ({ x: r.x, y: r.y })) };
  } else {
    return { canPass: false, takesDamage: false };
  }
};
