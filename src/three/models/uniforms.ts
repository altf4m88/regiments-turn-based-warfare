import { Nation } from '../../game/types';
import type { ShakoTrim } from './headgear';
import { BAVARIAN_BLUE, BLACK, BRASS, GOLD as BULLION, STEEL, WHITE } from './palette';

/*
 * Uniforms c. 1808–1815, keyed by the army a player chose: British regiments
 * (Foot Guards, Rifles, Royal Artillery, Royal Hussars...) in red, French ones
 * (Garde Nationale, Voltigeurs, Hussards, Chasseurs à Cheval...) in imperial blue.
 * Prussians wear the dark blue coat and grey trousers of 1813, with oilskin covers on
 * their shakos; Russians dark green with red collars under the dished kiwer of 1812.
 * Austrians are in white under the crested helmet they kept until 1809; the Poles of the
 * Duchy of Warsaw in navy and crimson with square-topped caps; Spaniards in the white
 * coats and cocked hats they met Napoleon in at Bailén in 1808. Bavarians are in cornflower
 * blue under the crested Raupenhelm, as in 1808 and 1809, but for hussars raised in 1813.
 * Saxons are in the white coats, white-edged cocked hats and powdered hair of 1806, their
 * guard and light horse in red, as they still fought at Wagram in 1809.
 * Swedes are in the short blue jackets and tall round hats of 1808, when they fought for
 * Finland; the Portuguese in the dark blue of 1806 under the high-fronted barretina, their
 * Caçadores in brown; Danes and Norwegians in red over dark blue under the new shako of 1808;
 * and Murat's Neapolitans in white and amaranth, as he dressed them from 1811.
 */

const GOLD = '#d9b44a';

const BRIT_RED = '#b02a20';
const BRIT_BUFF = '#dcc68c';
const BRIT_GREY = '#767a82';
const RIFLE_GREEN = '#33462f';
const BRIT_NAVY = '#27365e';

const FR_BLUE = '#27407f';
const FR_RED = '#b3261e';
const FR_GREEN = '#2f5a3c';
const CHAMOIS = '#d6b766';
const PL_CRIMSON = '#ad2446';

const PR_BLUE = '#232f58';
const PR_RED = '#b3302a';
const PR_GREY = '#81848b';
const PR_GREEN = '#36503a';
const SILVER = '#c9ccd1';
const SILESIAN = '#dcae3c';

const RU_GREEN = '#2a4533';
const RU_RED = '#b22f26';
const RU_YELLOW = '#d8b13e';
const RU_TURQUOISE = '#6db4b0';

const AT_WHITE = '#cdc7b8';
const AT_SKY = '#7fa9d1';
const AT_YELLOW = '#dfb03a';
const AT_RED = '#b0302a';
const AT_PIKE = '#8b959b';
const AT_GREEN = '#4c7a45';
const AT_ROE = '#7d5a3e';
const AT_PARROT = '#5f8f3e';

const PL_NAVY = '#24315f';
const PL_GREEN = '#2c4a38';
const PL_WHITE_METAL = '#dfe2e6';

const SP_WHITE = '#d3ccba';
const SP_RED = '#b5322b';
const SP_BLUE = '#2f4f96';
const SP_YELLOW = '#dcb03a';
const SP_SKY = '#5c8dbf';

const BV_BLUE = '#5f83b8';
const BV_NAVY = '#2b3c70';
const BV_GREEN = '#2f4d3c';
const BV_RED = '#b3302a';

const SX_WHITE = '#d6d3ca';
const SX_BLUE = '#2c4a88';
const SX_RED = '#ad2b26';
const SX_STOCK = '#a8322c';
const SX_YELLOW = '#dcb23c';
const SX_LIGHT_GREEN = '#6fa05a';
const SX_GREEN = '#30543a';
const SX_STRAW = '#e6dcbb';
const SX_SKY = '#5b86bd';
const SX_CRIMSON = '#a51d30';

const SW_BLUE = '#263a70';
const SW_YELLOW = '#dd9f33';
const SW_CORD = '#e0b13c';
const SW_GREY = '#8a8b8c';
const SW_GREEN = '#2f6b45';
const SW_RED = '#b3302a';
const SW_BUFF = '#d3b57a';
const SW_SILVER = '#b9bdc4';
const SW_BREECHES = '#e0dccf';

const PT_BLUE = '#2a3560';
const PT_SKY = '#5b8fcb';
const PT_CORD = '#3d62a8';
const PT_BROWN = '#5f4431';
const PT_YELLOW = '#d8b13e';
const PT_GREEN = '#3f7d4a';
const PT_RED = '#b3302a';
const PT_WHITE = '#dedace';

const DK_RED = '#ab2a2e';
const DK_SKY = '#7fb0d6';
const DK_NAVY = '#26345f';
const DK_GREEN = '#2b4a36';
const DK_CARMINE = '#a32038';
const DK_STRAW = '#e8d890';

const NA_WHITE = '#d8d3c8';
const NA_AMARANTH = '#a0244f';
const NA_SKY = '#3f6ea8';
const NA_YELLOW = '#dcae3a';
const NA_OCHRE = '#c9a35e';
const NA_GREEN = '#3f8a4a';

export type Headgear = 'belgic' | 'stovepipe' | 'french' | 'bicorne' | 'oilskin' | 'fieldcap' | 'kiwer' | 'bearskin' | 'guardshako' | 'mitre'
  /** The marines' lacquered round hat, and the horse artillery's crested helmet. */
  | 'roundhat' | 'tarleton'
  /** The Landwehr's soft peaked cap with its white metal cross. */
  | 'landwehrcap'
  /** Austria's crested helmet, its grenadiers' sloping fur cap, and the Jäger's hat turned up at one side. */
  | 'crested' | 'furcap' | 'corsican'
  /** The Poles' square-topped cap. */
  | 'czapka'
  /** The Spanish grenadiers' tall cap with an embroidered bag down its back. */
  | 'bagcap'
  /** Bavaria's helmet under its great woollen crest. */
  | 'raupenhelm'
  /** Sweden's round hat turned up at the left, its Life Grenadiers' under a pleated crest, and its light troops' tall cap without a peak. */
  | 'swedish' | 'swedishcrest' | 'swedishcap'
  /** The Portuguese shako with its high arched front, and the plainer one that Danes and Neapolitans had after the French. */
  | 'barretina' | 'plainshako';

/** What sets one regiment's headgear apart from another's of the same shape. */
export interface HatTrim {
  /** The metal plate of a fur cap or a Swedish hat (null for none), and the cloth behind a fur cap's crown or hanging from it. */
  plate?: string | null;
  patch?: string;
  /** A badge on that cloth; a bag down the back and its piping; and a peak. */
  badge?: string;
  bag?: [string, string];
  peak?: boolean;
  /** Lace along the brim of a cocked hat, or over the cloth of a fur cap. */
  lace?: string;
  /** A helmet's band, and its crest (or the ridge of it). */
  band?: string;
  crest?: string;
  /** The white eagle of the Poles. */
  eagle?: boolean;
  /** The cockade on a shako, from the rim inwards; without one a hussar's bears a skull. */
  cockade?: string[];
  /** The foot of the plume and its top, where they are of other colours, and whether it stands at little over half the usual height. */
  base?: string;
  tip?: string;
  short?: boolean;
  /** The second colour of plaited cords. */
  twist?: string;
  /** What else a plain shako carries. */
  shako?: ShakoTrim;
  /** Light infantry's bugle horn on the barretina, and the gilt or coloured button on the Swedish Jägers' cap. */
  horn?: boolean;
  button?: string;
  /** The charge on a Swedish light dragoon's shield. */
  shield?: string;
  /** How a regiment's cocked hats differ from the rest of the army's. */
  cocked?: Partial<CockedHat>;
  /** A fur cap with no plume at its side. */
  bare?: boolean;
}

/** How an army wears the cocked hat: its cockade from the rim inwards and the loop that holds it, its plume, and whether it points forwards rather than across. */
export interface CockedHat {
  cockade: string[];
  loop?: string;
  plume?: string;
  base?: string;
  foreAft?: boolean;
  /** A plume standing high over the hat, and the colour of its top where it has a third. */
  tall?: boolean;
  tip?: string;
  /** A tuft of wool above the cockade, and the colour of its middle. */
  pompon?: [string, string];
  /** Lace broad enough to tell from afar. */
  broad?: boolean;
}

export interface FootUniform {
  coat: string;
  /** Collar, cuffs and shoulder straps. */
  facing: string;
  /** Plastron lapels (French), or null for a single-breasted coat. */
  lapels: string | null;
  /** Their edging, where it is neither white nor the facing colour, and the loops of lace across them that a few regiments wore. */
  lapelEdge?: string;
  lapelLace?: string;
  /** Horizontal lace loops across the chest (British "bastion" lace), or null. */
  lace: string | null;
  /** Three rows of white-metal buttons in place of the lace, as the Rifles wore. */
  threeRows?: boolean;
  turnbacks: string;
  /** A long coat, its skirts reaching to the knee, instead of one cut away into tails. */
  longCoat?: boolean;
  trousers: string;
  belts: string;
  plume: string;
  headgear: Headgear;
  hat?: HatTrim;
  /** The knapsack, and the coat or blanket rolled on top of it. */
  pack: { body: string; roll: string | null } | null;
  /** What sits on the shoulders: plain straps, worsted tufts, fringed epaulettes, or a drummer's laced "swallow's nests". */
  shoulders: { kind: 'strap' | 'tuft' | 'epaulette' | 'nest'; color: string; /** A second colour mixed into the fringe. */ fringe?: string };
  /** Long black gaiters to the knee, or short ones under the trousers. */
  gaiters: 'long' | 'short';
  /** Two rows of buttons on a double-breasted coat, in this colour, or one row down the middle. */
  buttons?: string;
  singleBreasted?: boolean;
  /** Braid down the seams of tight trousers, and knotted on the thighs. */
  trouserBraid?: string;
  /** A cloth sash wound round the waist. */
  waist?: string;
  /** Cloth straps along the tops of the shoulders. */
  straps?: string;
  /** An edging on the collar and cuffs, where they would be lost against the coat. */
  piping?: string;
  /** The collar, where it differs from the cuffs. */
  collar?: string;
  /** Guards' lace: two bars at each side of the collar. */
  litzen?: string;
  /** Long-service stripes on the upper arm. */
  chevrons?: string;
  /** A standard bearer's broad cloth belt and the lace along its edges. */
  colourBelt?: { cloth: string; lace: string };
  /** Wears the officers' waist sash without being one. */
  sash?: boolean;
  /** A buttoned flap down the outside of each cuff. */
  cuffFlap?: string;
  /** A short sabre worn beside the bayonet, with a tassel of this colour on its white knot. */
  swordKnot?: string;
  /** The greatcoat, rolled and slung over the left shoulder. */
  greatcoat?: string;
  /** Cords looped round the cap, and whether it carries a tall plume or a pompon (on the Bavarian helmet, a tuft of wool). */
  cords?: string;
  tallPlume?: boolean;
  /** The waistcoat, where the coat is worn open below the chest. */
  waistcoat?: string;
  /** The cloth wound round the neck, where it is not black. */
  stock?: string;
  /** Hair dusted white and tied behind in a queue. */
  powdered?: boolean;
  /** The metal of buttons and belt plate, where it is not brass. */
  metal?: string;
  /** The front corners of a short jacket, turned back in this colour. The Danes' jackets had no tails behind. */
  corners?: string;
  tailless?: boolean;
  /** An edging round the shoulder straps, and along the belts. */
  strapEdge?: string;
  beltEdge?: string;
  /** A single belt over the left shoulder, where others cross two. */
  oneBelt?: boolean;
  /** A broad belt round the waist, and the stripes woven into it. */
  girdle?: { cloth: string; stripes?: string };
  /** Four broad bars of lace across the breast. */
  bars?: string;
  /** Musicians' lace of two colours in turn: on wings and lapels and climbing the sleeves in points, or laid along the seams of coat and sleeves. */
  livery?: { lace: [string, string]; seams?: boolean };
  /** An officer's gorget where he wears a sash as well, and the white band that Swedes tied round the left arm. */
  gorget?: string;
  armband?: string;
}

type CoreFootKind = 'line' | 'light' | 'gunner' | 'officer' | 'lightOfficer' | 'drummer' | 'bearer'
  | 'grenadier' | 'grenadierOfficer' | 'grenadierBearer';

/** Regiments only one army has, and grenadiers' drummers where they were dressed apart from the line's. */
export type NationalFootKind = 'youngGuard' | 'marine' | 'marineOfficer' | 'marineBearer' | 'rocketeer'
  | 'landwehr' | 'landwehrOfficer' | 'landwehrBearer' | 'volunteerJaeger' | 'grenadierDrummer';
export type FootKind = CoreFootKind | NationalFootKind;

/** A man's part in his regiment: it decides his drill, what he carries and how he is loaded. */
export type FootPart = 'ranker' | 'skirmisher' | 'officer' | 'drummer' | 'bearer' | 'gunner';
const FOOT_PARTS: Record<FootKind, FootPart> = {
  line: 'ranker', officer: 'officer', bearer: 'bearer', drummer: 'drummer',
  light: 'skirmisher', lightOfficer: 'officer', gunner: 'gunner',
  grenadier: 'ranker', grenadierOfficer: 'officer', grenadierBearer: 'bearer', grenadierDrummer: 'drummer',
  youngGuard: 'ranker', rocketeer: 'gunner', volunteerJaeger: 'skirmisher',
  marine: 'ranker', marineOfficer: 'officer', marineBearer: 'bearer',
  landwehr: 'ranker', landwehrOfficer: 'officer', landwehrBearer: 'bearer',
};
export const footPart = (kind: FootKind) => FOOT_PARTS[kind];

const britLine: FootUniform = {
  coat: BRIT_RED, facing: BRIT_BUFF, lapels: null, lace: WHITE, turnbacks: WHITE,
  trousers: BRIT_GREY, belts: WHITE, plume: WHITE, headgear: 'belgic',
  pack: { body: BLACK, roll: '#8d9099' },
  shoulders: { kind: 'tuft', color: WHITE }, gaiters: 'short',
};

const frLine: FootUniform = {
  coat: FR_BLUE, facing: FR_RED, lapels: WHITE, lace: null, turnbacks: WHITE,
  trousers: WHITE, belts: WHITE, plume: '#2f7a46', headgear: 'french',
  pack: { body: '#8a6844', roll: '#a89c84' },
  shoulders: { kind: 'strap', color: FR_BLUE }, gaiters: 'long',
};

const britRifles: FootUniform = {
  coat: RIFLE_GREEN, facing: BLACK, lapels: null, lace: BLACK, threeRows: true, turnbacks: RIFLE_GREEN,
  trousers: '#2b3728', belts: BLACK, plume: '#2c5a38', headgear: 'stovepipe', pack: null,
  shoulders: { kind: 'tuft', color: BLACK }, gaiters: 'short',
};

const frVoltigeurs: FootUniform = {
  coat: FR_BLUE, facing: CHAMOIS, lapels: FR_BLUE, lace: null, turnbacks: WHITE,
  trousers: FR_BLUE, belts: WHITE, plume: CHAMOIS, headgear: 'french', cords: '#7f9a4a', tallPlume: true, pack: null,
  shoulders: { kind: 'epaulette', color: '#7f9a4a' }, gaiters: 'short',
};

// Prussian musketeers: closed blue coats, grey trousers, the greatcoat rolled across the chest.
const prLine: FootUniform = {
  coat: PR_BLUE, facing: PR_RED, lapels: null, lace: null, turnbacks: PR_RED,
  trousers: PR_GREY, belts: WHITE, plume: WHITE, headgear: 'oilskin',
  pack: { body: '#7a5636', roll: null },
  shoulders: { kind: 'strap', color: PR_BLUE }, gaiters: 'short',
  buttons: '#d2a947', straps: WHITE, greatcoat: '#9a9b9e', cuffFlap: PR_BLUE, swordKnot: PR_RED,
};

// Prussian Jäger: green coats with red collars, black belts and hunting rifles.
const prJaeger: FootUniform = {
  ...prLine, coat: PR_GREEN, belts: BLACK, pack: null, shoulders: { kind: 'strap', color: PR_GREEN }, straps: PR_RED, greatcoat: undefined, cuffFlap: undefined, swordKnot: '#4f7d4a',
};

// The Silesian Landwehr: a long blue Litewka with the province's yellow collar, a soft cap and whatever trousers they came in.
const prLandwehr: FootUniform = {
  ...prLine, facing: PR_BLUE, collar: SILESIAN, turnbacks: PR_BLUE, longCoat: true, trousers: '#b7b0a0', belts: BLACK, oneBelt: true, headgear: 'landwehrcap',
  pack: null, straps: SILESIAN, greatcoat: '#8d8a84', cuffFlap: undefined, swordKnot: undefined,
};

// Volunteer Jäger, who clothed and armed themselves: hunting green, field caps, and a blanket of their own over the shoulder.
const prVolunteer: FootUniform = {
  ...prJaeger, headgear: 'fieldcap', trousers: '#8f8b82', greatcoat: '#8b6a45',
};

// Russian grenadiers: green coats, red collars and shoulder straps, white trousers, tall black plumes.
const ruLine: FootUniform = {
  coat: RU_GREEN, facing: RU_RED, lapels: null, lace: null, turnbacks: RU_RED,
  trousers: WHITE, belts: WHITE, plume: BLACK, headgear: 'kiwer', cords: WHITE, tallPlume: true,
  pack: { body: BLACK, roll: '#94897a' },
  shoulders: { kind: 'strap', color: RU_GREEN }, gaiters: 'long',
  buttons: '#d2a947', straps: RU_RED, cuffFlap: RU_GREEN, swordKnot: RU_RED,
};

// Russian Jägers: green from collar to ankle, piped red, with black belts.
const ruJaeger: FootUniform = {
  ...ruLine, facing: RU_GREEN, piping: RU_RED, trousers: '#2f4a37', belts: BLACK, plume: '#4f8a57', cords: '#4f8a57', tallPlume: false,
  pack: null, straps: '#7fa6c9', gaiters: 'short',
};

// The colours are carried by picked men, marked out by rank lace, gloves and a broad laced belt:
// a British ensign, a French porte-aigle, and Prussian and Russian sergeants.
const britBearer: FootUniform = {
  ...britLine, lace: GOLD, cords: GOLD, pack: null, shoulders: { kind: 'epaulette', color: GOLD }, sash: true, colourBelt: { cloth: WHITE, lace: GOLD },
};
const frBearer: FootUniform = {
  ...frLine, piping: GOLD, plume: FR_RED, tallPlume: true, cords: GOLD, pack: null, shoulders: { kind: 'epaulette', color: GOLD }, colourBelt: { cloth: FR_BLUE, lace: GOLD },
};
const prBearer: FootUniform = {
  ...prLine, piping: GOLD, headgear: 'guardshako', cords: undefined, pack: null, greatcoat: undefined, colourBelt: { cloth: PR_RED, lace: SILVER },
};
const ruBearer: FootUniform = {
  ...ruLine, piping: GOLD, cords: '#e2b23c', pack: null, colourBelt: { cloth: RU_RED, lace: GOLD },
};

// 1st Foot Guards: royal blue facings, laced wings and the bearskin.
const britGrenadier: FootUniform = {
  ...britLine, facing: '#2b3a72', headgear: 'bearskin', plume: WHITE, shoulders: { kind: 'nest', color: BRIT_RED }, swordKnot: WHITE,
};
const OLD_GUARD_CAP: HatTrim = { plate: '#b9783f', patch: '#b3261e' };
// Grenadiers of the Old Guard: bearskins with copper plates, red epaulettes and long-service stripes.
const frGrenadier: FootUniform = {
  ...frLine, collar: FR_BLUE, headgear: 'bearskin', hat: OLD_GUARD_CAP, plume: '#c0272d', shoulders: { kind: 'epaulette', color: '#c0272d' },
  cuffFlap: WHITE, chevrons: '#c0272d', swordKnot: '#c0272d', turnbacks: FR_RED,
};
// Prussian Guard Grenadiers in parade order: white lace, white trousers and the tall black bush.
const prGrenadier: FootUniform = {
  ...prLine, headgear: 'guardshako', plume: BLACK, tallPlume: true, cords: WHITE, litzen: WHITE, trousers: WHITE, gaiters: 'long', greatcoat: undefined,
  pack: { body: '#7a5636', roll: '#9a9b9e' },
};
// The Pavlovsky Grenadiers, who kept their brass mitre caps by the Tsar's leave.
const ruGrenadier: FootUniform = { ...ruLine, headgear: 'mitre', plume: WHITE, litzen: GOLD };

// Tirailleurs of the Young Guard: blue from collar to skirt, red shoulder straps, shakos with a tall plume.
const frYoungGuard: FootUniform = {
  ...frLine, lapels: FR_BLUE, turnbacks: FR_RED, plume: WHITE, tallPlume: true, cords: '#c0272d', straps: '#c0272d', gaiters: 'short', cuffFlap: FR_BLUE, swordKnot: '#c0272d',
};
// Royal Marines: scarlet with royal blue facings, white trousers and a black round hat.
const britMarine: FootUniform = {
  ...britLine, facing: '#2b3a72', trousers: '#e6e1d4', headgear: 'roundhat', pack: null, shoulders: { kind: 'strap', color: BRIT_RED }, straps: '#2b3a72',
};

// Austrian fusiliers, the Hoch- und Deutschmeister of Vienna: white coats faced in sky blue, and the crested helmet of 1798.
const atLine: FootUniform = {
  coat: AT_WHITE, facing: AT_SKY, lapels: null, lace: null, turnbacks: AT_SKY,
  trousers: AT_WHITE, belts: '#f4f1e9', plume: AT_YELLOW, headgear: 'crested', hat: { crest: AT_YELLOW },
  pack: { body: '#6d4d33', roll: '#83868c' },
  shoulders: { kind: 'strap', color: AT_WHITE }, gaiters: 'long',
  buttons: '#d2a947', singleBreasted: true,
};
// Hungarian grenadiers: the white coat over sky-blue breeches laced with yellow braid, and a fur cap sloping back from its brass plate.
const atGrenadier: FootUniform = {
  ...atLine, facing: AT_YELLOW, turnbacks: AT_YELLOW, trousers: '#6a98c8', trouserBraid: AT_YELLOW, gaiters: 'short',
  headgear: 'furcap', hat: { patch: AT_YELLOW, lace: WHITE }, cuffFlap: WHITE, swordKnot: AT_YELLOW,
};
// Feldjäger: pike grey with green collars, black belts, and a broad hat turned up at the left.
const atJaeger: FootUniform = {
  ...atLine, coat: AT_PIKE, facing: AT_GREEN, turnbacks: AT_GREEN, trousers: AT_PIKE, belts: BLACK, plume: '#3a7a40', headgear: 'corsican', cords: AT_GREEN,
  pack: null, shoulders: { kind: 'strap', color: AT_PIKE }, straps: AT_GREEN,
};
const atBearer: FootUniform = {
  ...atLine, piping: AT_YELLOW, pack: null, colourBelt: { cloth: AT_SKY, lace: AT_YELLOW }, tallPlume: true,
};

// The Duchy of Warsaw: navy jackets with white fronts and crimson collars, navy trousers, and the black czapka with its white eagle.
const plLine: FootUniform = {
  coat: PL_NAVY, facing: PL_CRIMSON, lapels: WHITE, lace: null, turnbacks: WHITE,
  trousers: PL_NAVY, belts: WHITE, plume: BLACK, headgear: 'czapka', cords: WHITE,
  pack: { body: '#8a6844', roll: '#8f9196' },
  shoulders: { kind: 'strap', color: PL_NAVY }, gaiters: 'short',
};
// Polish voltigeurs: yellow collars, green epaulettes, and a yellow plume on the cap.
const plVoltigeur: FootUniform = {
  ...plLine, collar: SP_YELLOW, trousers: WHITE, plume: '#d9bd3c', tallPlume: true, cords: '#5f9150', pack: null, shoulders: { kind: 'epaulette', color: '#4f8a4a' }, gaiters: 'long',
};
const plGrenadier: FootUniform = {
  ...plLine, trousers: WHITE, headgear: 'bearskin', hat: { patch: '#b3261e', eagle: true }, plume: '#c0272d',
  shoulders: { kind: 'epaulette', color: '#c0272d' }, gaiters: 'long', swordKnot: '#c0272d', cuffFlap: WHITE,
};
const plBearer: FootUniform = {
  ...plLine, piping: PL_WHITE_METAL, plume: PL_CRIMSON, tallPlume: true, cords: PL_WHITE_METAL, pack: null, shoulders: { kind: 'epaulette', color: PL_WHITE_METAL }, colourBelt: { cloth: PL_CRIMSON, lace: PL_WHITE_METAL },
};

// Spanish line infantry by the regulations of 1805: white from collar to breeches, faced in red, and the cocked hat with its red cockade.
const spLine: FootUniform = {
  coat: SP_WHITE, facing: SP_RED, lapels: SP_RED, lapelEdge: WHITE, lace: null, turnbacks: SP_RED,
  trousers: SP_WHITE, belts: '#f4f1e9', plume: '#c0272d', headgear: 'bicorne',
  pack: { body: '#7a5638', roll: '#8b7a62' },
  shoulders: { kind: 'strap', color: SP_WHITE }, gaiters: 'long',
};
// The volunteers of Catalonia: green jackets laced across with yellow braid, a red sash, and a helmet with a brown fur crest.
const spLight: FootUniform = {
  ...spLine, coat: '#3a6a3a', lapels: null, lapelEdge: undefined, lace: SP_YELLOW, turnbacks: SP_RED, plume: '#3f8a4a', headgear: 'tarleton', hat: { band: SP_YELLOW, crest: '#5a4030' },
  pack: null, shoulders: { kind: 'strap', color: '#3a6a3a' }, straps: SP_RED, waist: SP_RED,
};
const spGrenadier: FootUniform = {
  ...spLine, headgear: 'bagcap', hat: { patch: SP_RED, lace: '#efe0b4' }, swordKnot: SP_RED,
};
const spBearer: FootUniform = {
  ...spLine, hat: { lace: GOLD }, piping: GOLD, pack: null, shoulders: { kind: 'epaulette', color: GOLD }, colourBelt: { cloth: SP_RED, lace: GOLD },
};

// Bavarians: cornflower blue faced in red, under the great woollen crest of the Raupenhelm, a company's small tuft at its side.
const bvLine: FootUniform = {
  coat: BV_BLUE, facing: BV_RED, lapels: BV_RED, lapelEdge: WHITE, lace: null, turnbacks: BV_RED,
  trousers: WHITE, belts: WHITE, plume: WHITE, headgear: 'raupenhelm',
  pack: { body: '#7a5636', roll: '#8d9099' },
  shoulders: { kind: 'strap', color: BV_BLUE }, straps: BV_RED, gaiters: 'long',
};
// Light infantry: dark green with black lapels edged in red, grey trousers, rifles and the sharpshooters' green plume.
const bvLight: FootUniform = {
  ...bvLine, coat: BV_GREEN, facing: BLACK, collar: BV_RED, lapels: BLACK, lapelEdge: BV_RED, trousers: '#85888d', belts: BLACK, plume: '#3f8a4a', tallPlume: true,
  pack: null, shoulders: { kind: 'strap', color: BV_GREEN }, straps: '#3f8a4a', gaiters: 'short',
};
// Grenadiers of the King's Leib Regiment: the tall red plume of their company, and loops of white lace across the lapels.
const bvGrenadier: FootUniform = {
  ...bvLine, plume: '#c0272d', tallPlume: true, lapelEdge: BV_RED, lapelLace: WHITE, swordKnot: '#c0272d',
};
const bvBearer: FootUniform = {
  ...bvLine, litzen: SILVER, tallPlume: true, pack: null, colourBelt: { cloth: BAVARIAN_BLUE, lace: SILVER },
};

// Saxon musketeers: white coats open over white waistcoats, with the dark blue lapels of Prince Anton's and Prince Clemens's regiments, red neckcloths, and small cocked hats edged in white.
const sxLine: FootUniform = {
  coat: SX_WHITE, facing: SX_BLUE, lapels: SX_BLUE, lace: null, turnbacks: WHITE, waistcoat: '#ebe8df',
  trousers: '#e4e1d7', belts: '#f4f1e9', plume: WHITE, headgear: 'bicorne', hat: { lace: WHITE, cocked: { pompon: [WHITE, SX_BLUE] } },
  pack: { body: '#6d4a30', roll: null },
  shoulders: { kind: 'strap', color: SX_WHITE }, gaiters: 'long', swordKnot: WHITE, stock: SX_STOCK, powdered: true,
};
// The Schützen, picked marksmen: light green facings and a tall green plume, with rifles and no knapsack.
const sxLight: FootUniform = {
  ...sxLine, facing: SX_LIGHT_GREEN, lapels: SX_LIGHT_GREEN, hat: { lace: WHITE, cocked: { plume: '#3f8a4a', tall: true } }, pack: null, swordKnot: '#3f8a4a',
};
// The Life Grenadier Guard: red faced in yellow, white epaulettes, and tall bearskins with no plume.
const sxGrenadier: FootUniform = {
  ...sxLine, coat: SX_RED, facing: SX_YELLOW, lapels: SX_YELLOW, lapelEdge: SX_YELLOW, turnbacks: SX_YELLOW, waistcoat: undefined,
  headgear: 'bearskin', hat: { patch: SX_YELLOW, bare: true }, shoulders: { kind: 'epaulette', color: WHITE },
};
const sxBearer: FootUniform = {
  ...sxLine, hat: { lace: SILVER }, piping: SILVER, pack: null, swordKnot: undefined, colourBelt: { cloth: SX_BLUE, lace: SILVER },
};

// Swedish infantry of 1808, the Älvsborg Regiment: short blue jackets faced in orange yellow, grey breeches in black gaiters to the knee, a blue belt striped with yellow, and a tall round hat turned up at the left under a stiff yellow brush.
const swLine: FootUniform = {
  coat: SW_BLUE, facing: SW_YELLOW, lapels: null, lace: null, turnbacks: SW_YELLOW, corners: SW_YELLOW,
  trousers: SW_GREY, belts: '#f4f1e9', plume: SW_YELLOW, headgear: 'swedish', cords: SW_CORD,
  pack: { body: '#6d4d33', roll: '#8f9196' },
  shoulders: { kind: 'strap', color: SW_BLUE }, straps: SW_BLUE, strapEdge: SW_YELLOW, gaiters: 'long',
  buttons: '#d2a947', singleBreasted: true, oneBelt: true, girdle: { cloth: SW_BLUE, stripes: SW_YELLOW },
};
// Jägers of Finland: grey from collar to gaiters, faced in green, with black belts, short rifles, and a tall cap without a peak.
const swLight: FootUniform = {
  ...swLine, coat: SW_GREY, facing: SW_GREEN, turnbacks: SW_GREEN, corners: SW_GREEN, litzen: WHITE, belts: BLACK, plume: SW_GREEN, headgear: 'swedishcap', hat: { button: '#d98a2b' },
  pack: null, shoulders: { kind: 'strap', color: SW_GREY }, straps: SW_GREY, strapEdge: SW_GREEN, girdle: { cloth: SW_YELLOW, stripes: '#3a5fa0' },
};
// The Life Grenadiers: blue faced in red, two bars of white lace at the collar, blue breeches knotted in white, and a pleated black crest over a pediment of white metal.
const swGrenadier: FootUniform = {
  ...swLine, facing: SW_RED, turnbacks: SW_RED, corners: SW_RED, strapEdge: SW_RED, litzen: WHITE, trousers: SW_BLUE, trouserBraid: WHITE,
  plume: WHITE, headgear: 'swedishcrest', hat: { plate: '#d4d8dc' },
};
// Sergeants and musicians kept the cocked hat, laced in silver.
const SW_COCKED: Partial<FootUniform> = { headgear: 'bicorne', hat: { lace: SILVER }, pack: null };
const swOfficer: Partial<FootUniform> = {
  trousers: SW_BREECHES, trouserBraid: undefined, pack: null, shoulders: { kind: 'epaulette', color: SILVER }, straps: undefined, girdle: undefined, gorget: SILVER, armband: '#efece2',
};

// Portugal's 1st Infantry, the Lippe Regiment, by the regulations of 1806: dark blue with white cuffs and linings, and the barretina under a white plume, its cords plaited of blue and the division's white.
const ptLine: FootUniform = {
  coat: PT_BLUE, facing: PT_WHITE, collar: PT_BLUE, piping: PT_WHITE, lapels: null, lace: null, turnbacks: PT_WHITE,
  trousers: PT_WHITE, belts: '#f4f1e9', plume: WHITE, headgear: 'barretina', cords: PT_CORD, hat: { twist: WHITE },
  pack: { body: '#7a5638', roll: '#6f665c' },
  shoulders: { kind: 'strap', color: PT_BLUE }, straps: PT_BLUE, strapEdge: PT_WHITE, gaiters: 'short',
  buttons: '#d2a947', singleBreasted: true,
};
// The 1st Caçadores: brown jackets corded in yellow, sky-blue cuffs, black belts, and green plumes over a brass bugle horn.
const ptLight: FootUniform = {
  ...ptLine, coat: PT_BROWN, facing: PT_SKY, collar: PT_BROWN, piping: PT_GREEN, lace: PT_YELLOW, turnbacks: PT_BROWN, trousers: PT_BROWN, belts: BLACK, plume: PT_GREEN, cords: PT_GREEN, hat: { horn: true },
  pack: null, shoulders: { kind: 'strap', color: PT_BROWN }, straps: PT_BROWN, strapEdge: PT_GREEN, buttons: undefined,
};
// Grenadiers of the line: straps fringed in blue and the division's white, a taller plume, a sabre, and gaiters to the knee.
const ptGrenadier: FootUniform = {
  ...ptLine, shoulders: { kind: 'epaulette', color: PT_CORD, fringe: WHITE }, tallPlume: true, swordKnot: PT_CORD, gaiters: 'long',
};
const ptOfficer: Partial<FootUniform> = {
  piping: GOLD, cords: GOLD, hat: { twist: PT_CORD }, pack: null, shoulders: { kind: 'epaulette', color: GOLD }, straps: undefined, swordKnot: undefined,
};

// Danish infantry of 1808, the King's Regiment: short red jackets without tails, light blue lapels, white corners turned back in front, dark blue trousers knotted in white, and a plain black shako under a short white plume.
const dkLine: FootUniform = {
  coat: DK_RED, facing: DK_SKY, lapels: DK_SKY, lapelEdge: '#6496bd', lace: null, turnbacks: WHITE, corners: WHITE, tailless: true,
  trousers: DK_NAVY, trouserBraid: WHITE, belts: '#f4f1e9', plume: WHITE, headgear: 'plainshako', cords: WHITE, tallPlume: true, hat: { short: true, cockade: ['#38342f'], shako: { loop: WHITE } },
  pack: { body: '#6b4630', roll: '#8d9099' },
  shoulders: { kind: 'strap', color: DK_RED }, straps: DK_SKY, gaiters: 'short', metal: SILVER,
};
// The Jäger Corps of Schleswig: dark green with black lapels piped in white, grey trousers, black belts, rifles, and green plumes and cords.
const dkLight: FootUniform = {
  ...dkLine, coat: DK_GREEN, facing: BLACK, piping: WHITE, lapels: BLACK, lapelEdge: WHITE, trousers: '#85888d', trouserBraid: undefined, belts: BLACK, plume: '#3f8a4a', cords: '#3f8a4a',
  pack: null, shoulders: { kind: 'strap', color: DK_GREEN }, straps: '#6fa05a',
};
// The Royal Foot Guard: long red coats barred with silver, light blue collars, and a peaked bearskin with a silver plate, a white plume dipped in light blue, and a light blue bag.
const dkGrenadier: FootUniform = {
  ...dkLine, lapels: null, lapelEdge: undefined, bars: SILVER, piping: SILVER, corners: undefined, tailless: false, trouserBraid: undefined,
  headgear: 'bearskin', hat: { plate: '#d4d8dc', tip: DK_SKY, peak: true, bag: [DK_SKY, WHITE] }, straps: SILVER, swordKnot: DK_RED,
};
// Officers wore long coats with tails, epaulettes in their buttons' metal, and cords of red and yellow.
const dkOfficer: Partial<FootUniform> = {
  corners: undefined, tailless: false, trousers: SW_BREECHES, trouserBraid: undefined, cords: DK_RED, pack: null, shoulders: { kind: 'epaulette', color: SILVER }, straps: undefined, swordKnot: undefined,
};

// Murat's Neapolitan line, the 4th Regiment, Real Sannita: white coats faced in amaranth, and the French shako with a brass shield and a cockade of white and amaranth.
const naLine: FootUniform = {
  coat: NA_WHITE, facing: NA_AMARANTH, lapels: NA_AMARANTH, lapelEdge: WHITE, piping: WHITE, lace: null, turnbacks: NA_AMARANTH,
  trousers: '#d9d5ca', belts: '#f4f1e9', plume: '#6a9fd0', headgear: 'plainshako', hat: { cockade: [WHITE, NA_AMARANTH], shako: { shield: BRASS, stays: true, scales: true } },
  pack: { body: '#8a6844', roll: '#a89c84' },
  shoulders: { kind: 'strap', color: NA_WHITE }, straps: NA_WHITE, strapEdge: NA_AMARANTH, gaiters: 'short',
};
// Voltigeurs of the light infantry: sky blue from collar to ankle, edged in yellow, with green epaulettes and a green plume dipped in chamois.
const naLight: FootUniform = {
  ...naLine, coat: NA_SKY, facing: NA_SKY, collar: CHAMOIS, piping: '#e6d27a', lapels: NA_SKY, lapelEdge: '#e6d27a', turnbacks: NA_SKY, trousers: NA_SKY,
  plume: NA_GREEN, tallPlume: true, cords: NA_GREEN, hat: { tip: CHAMOIS, cockade: [WHITE, NA_AMARANTH], shako: { shield: STEEL, stays: true, scales: true } },
  pack: null, shoulders: { kind: 'epaulette', color: NA_GREEN }, straps: undefined, metal: SILVER,
};
// Grenadiers of the Royal Guard: imperial blue with amaranth lapels looped in yellow, ochre belts edged in white, and bearskins with no plate.
const naGrenadier: FootUniform = {
  ...naLine, coat: FR_BLUE, piping: undefined, lapelEdge: NA_AMARANTH, lapelLace: NA_YELLOW, trousers: PT_WHITE, belts: NA_OCHRE, beltEdge: WHITE, plume: '#b02a5c', cords: '#b02a5c',
  headgear: 'bearskin', hat: { plate: null, patch: NA_AMARANTH, badge: NA_YELLOW }, shoulders: { kind: 'epaulette', color: '#b02a5c' }, straps: undefined, gaiters: 'long', swordKnot: NA_AMARANTH,
};
const NA_OFFICER_SHAKO: HatTrim = { cockade: [WHITE, NA_AMARANTH], shako: { shield: BRASS, bands: GOLD, rim: true, scales: true } };
const naOfficer: Partial<FootUniform> = { plume: WHITE, tallPlume: true, cords: GOLD, pack: null, shoulders: { kind: 'epaulette', color: GOLD }, straps: undefined, swordKnot: undefined };

const FOOT_UNIFORMS: Record<Nation, Record<CoreFootKind, FootUniform> & Partial<Record<NationalFootKind, FootUniform>>> = {
  british: {
    line: britLine,
    bearer: britBearer,
    grenadier: britGrenadier,
    grenadierOfficer: { ...britGrenadier, lace: GOLD, cords: GOLD, pack: null, shoulders: { kind: 'epaulette', color: GOLD } },
    grenadierBearer: { ...britBearer, facing: britGrenadier.facing, headgear: 'bearskin' },
    // 95th Rifles: rifle-green jackets, black facings and belts.
    light: britRifles,
    lightOfficer: { ...britRifles, headgear: 'bicorne', shoulders: { kind: 'strap', color: BLACK } },
    // Royal Artillery: dark blue with red facings and yellow lace.
    gunner: {
      coat: BRIT_NAVY, facing: BRIT_RED, lapels: null, lace: GOLD, turnbacks: BRIT_RED,
      trousers: BRIT_GREY, belts: WHITE, plume: WHITE, headgear: 'belgic', pack: null,
      shoulders: { kind: 'tuft', color: GOLD }, gaiters: 'short',
    },
    officer: { ...britLine, lace: GOLD, headgear: 'bicorne', pack: null, shoulders: { kind: 'epaulette', color: GOLD } },
    // Drummers wore "reversed colours": the regiment's facing colour as their coat.
    drummer: { ...britLine, coat: BRIT_BUFF, facing: BRIT_RED, lace: BRIT_RED, turnbacks: BRIT_RED, pack: null },
    marine: britMarine,
    marineOfficer: { ...britMarine, lace: GOLD, headgear: 'bicorne', shoulders: { kind: 'epaulette', color: GOLD }, straps: undefined },
    marineBearer: { ...britBearer, facing: britMarine.facing, trousers: britMarine.trousers, headgear: 'roundhat' },
    // The Rocket Troop belonged to the Royal Horse Artillery: laced blue jackets and crested helmets.
    rocketeer: {
      coat: BRIT_NAVY, facing: BRIT_RED, lapels: null, lace: GOLD, turnbacks: BRIT_RED,
      trousers: BRIT_GREY, belts: WHITE, plume: WHITE, headgear: 'tarleton', pack: null,
      shoulders: { kind: 'strap', color: BRIT_NAVY }, straps: BRIT_RED, gaiters: 'short',
    },
  },
  french: {
    line: frLine,
    bearer: frBearer,
    grenadier: frGrenadier,
    grenadierOfficer: { ...frGrenadier, cords: GOLD, pack: null, shoulders: { kind: 'epaulette', color: GOLD }, chevrons: undefined },
    grenadierBearer: { ...frBearer, collar: FR_BLUE, headgear: 'bearskin', hat: OLD_GUARD_CAP, plume: '#c0272d', cuffFlap: WHITE, turnbacks: FR_RED },
    // Voltigeurs: blue coats with chamois collars and yellow-green plumes.
    light: frVoltigeurs,
    lightOfficer: { ...frVoltigeurs, headgear: 'bicorne', shoulders: { kind: 'epaulette', color: GOLD } },
    // Artillerie à pied: all blue with red cuffs and epaulettes.
    gunner: {
      coat: FR_BLUE, facing: FR_RED, lapels: FR_BLUE, lace: null, turnbacks: FR_RED,
      trousers: FR_BLUE, belts: WHITE, plume: FR_RED, headgear: 'french', cords: FR_RED, tallPlume: true, pack: null,
      shoulders: { kind: 'epaulette', color: FR_RED }, gaiters: 'long',
    },
    officer: { ...frLine, headgear: 'bicorne', pack: null, shoulders: { kind: 'epaulette', color: GOLD } },
    // 1812 Imperial livery: green coats with yellow lace.
    drummer: { ...frLine, coat: FR_GREEN, facing: FR_RED, lapels: FR_GREEN, lace: GOLD, pack: null },
    youngGuard: frYoungGuard,
  },
  prussian: {
    line: prLine,
    bearer: prBearer,
    grenadier: prGrenadier,
    grenadierOfficer: { ...prGrenadier, cords: SILVER, litzen: SILVER, pack: null, shoulders: { kind: 'epaulette', color: SILVER }, straps: undefined },
    grenadierBearer: { ...prBearer, plume: BLACK, tallPlume: true, cords: WHITE, litzen: WHITE, piping: undefined, trousers: WHITE, gaiters: 'long' },
    light: prJaeger,
    lightOfficer: { ...prJaeger, headgear: 'fieldcap', shoulders: { kind: 'epaulette', color: SILVER }, straps: undefined },
    // Artillery: blue with black collars and cuffs edged in red.
    gunner: { ...prLine, facing: BLACK, piping: PR_RED, belts: BLACK, straps: PR_RED, pack: null, greatcoat: undefined, cuffFlap: undefined },
    // Officers left their shakos behind for the peaked field cap.
    officer: { ...prLine, headgear: 'fieldcap', pack: null, greatcoat: undefined, shoulders: { kind: 'epaulette', color: SILVER }, straps: undefined },
    drummer: { ...prLine, pack: null, greatcoat: undefined, shoulders: { kind: 'nest', color: PR_RED }, straps: undefined },
    landwehr: prLandwehr,
    landwehrOfficer: { ...prLandwehr, greatcoat: undefined, shoulders: { kind: 'epaulette', color: SILVER }, straps: undefined },
    landwehrBearer: { ...prLandwehr, greatcoat: undefined, colourBelt: { cloth: SILESIAN, lace: SILVER } },
    volunteerJaeger: prVolunteer,
  },
  russian: {
    line: ruLine,
    bearer: ruBearer,
    grenadier: ruGrenadier,
    grenadierOfficer: { ...ruGrenadier, pack: null, shoulders: { kind: 'epaulette', color: GOLD }, straps: undefined },
    grenadierBearer: { ...ruBearer, headgear: 'mitre', plume: WHITE, litzen: GOLD, piping: undefined },
    light: ruJaeger,
    lightOfficer: { ...ruJaeger, cords: SILVER, shoulders: { kind: 'epaulette', color: GOLD }, straps: undefined },
    // Artillery: black collars and cuffs edged in red, red cords on the kiwer.
    gunner: { ...ruLine, facing: BLACK, piping: RU_RED, trousers: '#2f4a37', plume: RU_RED, cords: RU_RED, tallPlume: false, pack: null, gaiters: 'short' },
    officer: { ...ruLine, cords: SILVER, pack: null, shoulders: { kind: 'epaulette', color: GOLD }, straps: undefined },
    // Drummers were laced in white from collar to cuff.
    drummer: { ...ruLine, lace: WHITE, plume: RU_RED, pack: null, shoulders: { kind: 'nest', color: RU_RED }, straps: undefined },
  },
  austrian: {
    line: atLine,
    bearer: atBearer,
    grenadier: atGrenadier,
    grenadierOfficer: { ...atGrenadier, hat: { patch: AT_YELLOW, lace: GOLD }, piping: GOLD, pack: null, cuffFlap: undefined, swordKnot: undefined },
    grenadierBearer: { ...atGrenadier, piping: AT_YELLOW, pack: null, cuffFlap: undefined, colourBelt: { cloth: '#6a98c8', lace: AT_YELLOW } },
    light: atJaeger,
    lightOfficer: { ...atJaeger, cords: GOLD, tallPlume: true, straps: undefined, piping: GOLD },
    // Artillery: roe-brown coats faced in red, and the black cocked hat.
    gunner: { ...atLine, coat: AT_ROE, facing: AT_RED, turnbacks: AT_RED, headgear: 'bicorne', hat: undefined, pack: null, shoulders: { kind: 'strap', color: AT_ROE }, straps: AT_RED },
    // Officers marked by a higher crest of gold and black, and the yellow and black sash.
    officer: { ...atLine, hat: { crest: GOLD }, tallPlume: true, piping: GOLD, pack: null },
    drummer: { ...atLine, pack: null, shoulders: { kind: 'nest', color: AT_SKY } },
  },
  polish: {
    line: plLine,
    bearer: plBearer,
    grenadier: plGrenadier,
    grenadierOfficer: { ...plGrenadier, cords: GOLD, pack: null, shoulders: { kind: 'epaulette', color: GOLD }, cuffFlap: undefined, swordKnot: undefined },
    grenadierBearer: { ...plBearer, trousers: WHITE, gaiters: 'long', headgear: 'bearskin', hat: plGrenadier.hat, plume: '#c0272d' },
    light: plVoltigeur,
    lightOfficer: { ...plVoltigeur, cords: GOLD, shoulders: { kind: 'epaulette', color: GOLD } },
    // Foot artillery: dark green with black collars and lapels edged in red, and a shako with red cords.
    gunner: {
      ...plLine, coat: PL_GREEN, facing: BLACK, lapels: BLACK, lapelEdge: PL_CRIMSON, piping: PL_CRIMSON, turnbacks: BLACK, trousers: PL_GREEN,
      headgear: 'french', hat: { eagle: true }, cords: FR_RED, plume: FR_RED, tallPlume: true, pack: null, shoulders: { kind: 'epaulette', color: FR_RED },
    },
    officer: { ...plLine, headgear: 'bicorne', pack: null, shoulders: { kind: 'epaulette', color: GOLD } },
    drummer: { ...plLine, lapels: PL_CRIMSON, lapelEdge: WHITE, plume: PL_CRIMSON, tallPlume: true, pack: null, shoulders: { kind: 'nest', color: PL_CRIMSON } },
  },
  spanish: {
    line: spLine,
    bearer: spBearer,
    grenadier: spGrenadier,
    grenadierOfficer: { ...spGrenadier, hat: { patch: SP_RED, lace: GOLD }, piping: GOLD, pack: null, shoulders: { kind: 'epaulette', color: GOLD }, swordKnot: undefined },
    grenadierBearer: { ...spBearer, headgear: 'bagcap', hat: spGrenadier.hat },
    light: spLight,
    lightOfficer: { ...spLight, lace: GOLD, shoulders: { kind: 'epaulette', color: GOLD }, straps: undefined },
    // The Royal Corps of Artillery: blue faced in red, the hat edged with yellow lace.
    gunner: { ...spLine, coat: SP_BLUE, lapels: SP_BLUE, lapelEdge: SP_RED, hat: { lace: SP_YELLOW }, pack: null, shoulders: { kind: 'strap', color: SP_BLUE }, straps: SP_RED },
    officer: { ...spLine, piping: GOLD, pack: null, shoulders: { kind: 'epaulette', color: GOLD } },
    // Drummers wore the King's livery of blue and red.
    drummer: { ...spLine, coat: '#2a3c72', pack: null, shoulders: { kind: 'nest', color: SP_RED } },
  },
  bavarian: {
    line: bvLine,
    bearer: bvBearer,
    grenadier: bvGrenadier,
    // Officers showed their rank in silver on the collar, not on the shoulders.
    grenadierOfficer: { ...bvGrenadier, lapelLace: SILVER, litzen: SILVER, pack: null, straps: undefined, swordKnot: undefined },
    grenadierBearer: { ...bvGrenadier, litzen: SILVER, pack: null, colourBelt: { cloth: BAVARIAN_BLUE, lace: SILVER } },
    light: bvLight,
    lightOfficer: { ...bvLight, litzen: SILVER, straps: undefined },
    // Foot artillery: dark blue with black lapels edged in red.
    gunner: { ...bvLine, coat: BV_NAVY, lapels: BLACK, lapelEdge: BV_RED, trousers: BV_NAVY, plume: '#c0272d', pack: null, shoulders: { kind: 'strap', color: BV_NAVY }, gaiters: 'short' },
    officer: { ...bvLine, litzen: SILVER, tallPlume: true, pack: null, straps: undefined },
    drummer: { ...bvLine, pack: null, shoulders: { kind: 'nest', color: BV_RED }, straps: undefined },
  },
  saxon: {
    line: sxLine,
    bearer: sxBearer,
    grenadier: sxGrenadier,
    // Officers kept to the cocked hat, broadly laced, and showed their rank by a silver and crimson sash.
    grenadierOfficer: { ...sxGrenadier, headgear: 'bicorne', hat: { lace: SILVER }, lapelLace: SILVER, pack: null, shoulders: { kind: 'epaulette', color: SILVER }, swordKnot: undefined, stock: undefined },
    grenadierBearer: { ...sxGrenadier, piping: SILVER, pack: null, swordKnot: undefined, colourBelt: { cloth: SX_YELLOW, lace: SILVER } },
    light: sxLight,
    lightOfficer: { ...sxLight, hat: { ...sxLight.hat, lace: SILVER }, swordKnot: undefined, stock: undefined },
    // Artillery: dark green faced in red over straw-coloured breeches, the hat edged in yellow under a white plume.
    gunner: {
      ...sxLine, coat: SX_GREEN, facing: SX_RED, lapels: SX_RED, turnbacks: SX_RED, waistcoat: SX_STRAW, trousers: SX_STRAW,
      hat: { lace: SX_YELLOW, cocked: { plume: WHITE } }, pack: null, shoulders: { kind: 'strap', color: SX_GREEN },
    },
    officer: { ...sxLine, hat: { lace: SILVER }, pack: null, swordKnot: undefined, stock: undefined },
    // Musicians carried a plume of white, yellow and blue.
    drummer: { ...sxLine, hat: { lace: WHITE, cocked: { plume: SX_YELLOW, base: WHITE, tip: '#2f58a6', tall: true } }, pack: null, shoulders: { kind: 'nest', color: SX_BLUE }, swordKnot: undefined },
    grenadierDrummer: { ...sxGrenadier, pack: null, shoulders: { kind: 'nest', color: SX_YELLOW }, swordKnot: undefined },
  },
  swedish: {
    line: swLine,
    bearer: { ...swLine, ...SW_COCKED, piping: SILVER, colourBelt: { cloth: SW_BLUE, lace: SW_CORD } },
    grenadier: swGrenadier,
    grenadierOfficer: { ...swGrenadier, ...swOfficer },
    grenadierBearer: { ...swGrenadier, ...SW_COCKED, piping: SILVER, colourBelt: { cloth: SW_BLUE, lace: SW_CORD } },
    light: swLight,
    lightOfficer: { ...swLight, ...swOfficer },
    // The Göta Artillery: blue to the knee with a yellow collar, broad buff belts, and a paler brush on the hat.
    gunner: { ...swLine, facing: SW_BLUE, collar: SW_YELLOW, turnbacks: SW_BLUE, corners: SW_BLUE, trousers: SW_BLUE, belts: SW_BUFF, plume: '#e8dcae', pack: null, girdle: { cloth: SW_BUFF } },
    officer: { ...swLine, ...swOfficer },
    drummer: { ...swLine, ...SW_COCKED, shoulders: { kind: 'nest', color: SW_YELLOW }, straps: undefined },
    grenadierDrummer: { ...swGrenadier, ...SW_COCKED, shoulders: { kind: 'nest', color: SW_RED }, straps: undefined },
  },
  portuguese: {
    line: ptLine,
    bearer: { ...ptLine, ...ptOfficer, sash: true, colourBelt: { cloth: '#f1eee6', lace: GOLD } },
    grenadier: ptGrenadier,
    grenadierOfficer: { ...ptGrenadier, ...ptOfficer },
    grenadierBearer: { ...ptGrenadier, ...ptOfficer, sash: true, colourBelt: { cloth: '#f1eee6', lace: GOLD } },
    light: ptLight,
    lightOfficer: { ...ptLight, ...ptOfficer, lace: GOLD, piping: PT_GREEN, hat: { horn: true, twist: PT_GREEN } },
    // The 2nd Artillery, of the Algarve: black collars and cuffs, red linings and cords, and a black plume.
    gunner: { ...ptLine, facing: BLACK, collar: BLACK, piping: PT_RED, turnbacks: PT_RED, trousers: PT_BLUE, plume: BLACK, cords: PT_RED, hat: undefined, pack: null, strapEdge: PT_RED },
    officer: { ...ptLine, ...ptOfficer },
    // Drummers were dressed as the men, with blue lace edged in the division's colour on every seam.
    drummer: { ...ptLine, pack: null, livery: { lace: ['#4a78c0', WHITE], seams: true } },
    grenadierDrummer: { ...ptGrenadier, pack: null, swordKnot: undefined, livery: { lace: ['#4a78c0', WHITE], seams: true } },
  },
  danish: {
    line: dkLine,
    bearer: { ...dkLine, piping: SILVER, cords: SILVER, pack: null, colourBelt: { cloth: DK_SKY, lace: SILVER } },
    grenadier: dkGrenadier,
    grenadierOfficer: { ...dkGrenadier, ...dkOfficer, cords: GOLD },
    grenadierBearer: { ...dkGrenadier, pack: null, swordKnot: undefined, colourBelt: { cloth: DK_SKY, lace: SILVER } },
    light: dkLight,
    lightOfficer: { ...dkLight, ...dkOfficer, trousers: '#85888d', hat: { ...dkLight.hat, twist: NA_YELLOW } },
    // Artillery: red with dark blue collar, cuffs and trousers, and the barest shako in the army, its short plume dark blue.
    gunner: {
      ...dkLine, facing: DK_NAVY, lapels: null, buttons: '#d2a947', corners: DK_NAVY, trouserBraid: undefined, plume: '#33477f', cords: undefined, hat: { short: true, cockade: ['#38342f'], shako: { loop: '#d2a947' } },
      pack: null, straps: DK_NAVY, metal: undefined,
    },
    officer: { ...dkLine, ...dkOfficer, hat: { ...dkLine.hat, twist: NA_YELLOW } },
    drummer: { ...dkLine, pack: null, shoulders: { kind: 'nest', color: DK_SKY }, straps: undefined },
    grenadierDrummer: { ...dkGrenadier, pack: null, shoulders: { kind: 'nest', color: DK_SKY }, straps: undefined, swordKnot: undefined },
  },
  neapolitan: {
    line: naLine,
    bearer: { ...naLine, ...naOfficer, piping: GOLD, colourBelt: { cloth: NA_AMARANTH, lace: GOLD } },
    grenadier: naGrenadier,
    grenadierOfficer: { ...naGrenadier, ...naOfficer, plume: naGrenadier.plume, lapelLace: GOLD, piping: GOLD },
    grenadierBearer: { ...naGrenadier, ...naOfficer, plume: naGrenadier.plume, piping: GOLD, colourBelt: { cloth: NA_AMARANTH, lace: GOLD } },
    light: naLight,
    // The light infantry's metal was white, and so was its officers'.
    lightOfficer: { ...naLight, cords: SILVER, shoulders: { kind: 'epaulette', color: SILVER } },
    // Foot artillery: imperial blue to the ankle, the red trimmings it had from the French changed to amaranth.
    gunner: {
      ...naLine, coat: FR_BLUE, lapels: FR_BLUE, lapelEdge: NA_AMARANTH, piping: undefined, trousers: FR_BLUE, plume: '#b02a5c', tallPlume: true, cords: '#b02a5c', pack: null,
      shoulders: { kind: 'epaulette', color: '#b02a5c' }, straps: undefined, cuffFlap: FR_BLUE, gaiters: 'long',
    },
    officer: { ...naLine, ...naOfficer, hat: NA_OFFICER_SHAKO },
    // Drummers wore Murat's livery from 1811: lace chequered in white and amaranth.
    drummer: { ...naLine, pack: null, shoulders: { kind: 'nest', color: NA_AMARANTH }, straps: undefined, livery: { lace: [WHITE, '#b02a5c'] } },
    grenadierDrummer: { ...naGrenadier, pack: null, shoulders: { kind: 'nest', color: NA_AMARANTH }, swordKnot: undefined, livery: { lace: [WHITE, '#b02a5c'] } },
  },
};

export const hasOwnUniform = (n: Nation, kind: FootKind) => !!FOOT_UNIFORMS[n][kind];

/** What a man of this kind wears; an army without such a regiment dresses him as its line. */
export const footUniform = (n: Nation, kind: FootKind): FootUniform => FOOT_UNIFORMS[n][kind] ?? FOOT_UNIFORMS[n].line;

/** What else sets an army's foot apart: how its kit is made rather than how it is coloured. */
export interface FootKitStyle {
  /** Knapsacks of hide or of painted canvas, the colour of their straps, and what is buckled on behind: a mess tin, cooking pot or flask. */
  pack: { surf: 'fur' | 'leather'; strap: string; carries?: 'tin' | 'pot' | 'flask' };
  /** A wooden canteen in this colour, worn with a white haversack; elsewhere the line carries a plain bread bag. */
  canteen?: string;
  /** Whether light infantry carry short rifles (with a powder horn) rather than muskets. */
  rifles: boolean;
  /** Musket furniture, and broad barrel bands or slim ramrod pipes. */
  fittings: 'brass' | 'steel';
  bands: boolean;
  /** The officers' waist sash and its stripes, or a belt of lace fastened with a plate; the French wear a gorget and sword belt instead. */
  sash: { color: string; stripe: string | null; belt?: boolean } | null;
  /** The cocked hat, or null in armies whose officers have left it behind. */
  cockedHat: CockedHat | null;
  /** The drum's shell, and its hoops where they are painted in stripes rather than in the facing colour. */
  drum: { surf: 'paint' | 'brass'; color: string; hoops?: [string, string] };
  /** The staff of the regiment's colour, painted in a spiral by some, and what stands at its head: gilt unless another metal is named. */
  pole: { color: string; spiral?: string; finial: 'spear' | 'eagle' | 'blade'; metal?: string };
}

export const FOOT_KIT: Record<Nation, FootKitStyle> = {
  british: {
    pack: { surf: 'leather', strap: '#d8d3c6', carries: 'tin' }, canteen: '#5f83a8', rifles: true, fittings: 'brass', bands: false,
    sash: { color: '#a51d30', stripe: null }, cockedHat: { cockade: [BLACK], plume: WHITE, base: FR_RED, foreAft: true }, drum: { surf: 'paint', color: '#e6dfcc' }, pole: { color: '#7a4a24', finial: 'spear' },
  },
  french: {
    pack: { surf: 'fur', strap: WHITE }, rifles: false, fittings: 'steel', bands: true,
    sash: null, cockedHat: { cockade: ['#c0272d', WHITE, '#24408f'], plume: '#c0272d', base: '#24408f' }, drum: { surf: 'brass', color: '#c9983a' }, pole: { color: '#2c477f', finial: 'eagle' },
  },
  prussian: {
    pack: { surf: 'fur', strap: WHITE, carries: 'pot' }, rifles: true, fittings: 'brass', bands: true,
    sash: { color: SILVER, stripe: BLACK }, cockedHat: null, drum: { surf: 'brass', color: '#c9983a' }, pole: { color: '#ded8c6', finial: 'blade' },
  },
  russian: {
    pack: { surf: 'leather', strap: WHITE, carries: 'flask' }, rifles: false, fittings: 'brass', bands: true,
    sash: { color: SILVER, stripe: '#c27a2c' }, cockedHat: null, drum: { surf: 'brass', color: '#c9983a' }, pole: { color: '#2e2a26', finial: 'blade' },
  },
  austrian: {
    pack: { surf: 'fur', strap: '#f4f1e9' }, rifles: true, fittings: 'steel', bands: true,
    sash: { color: AT_YELLOW, stripe: BLACK }, cockedHat: { cockade: [BLACK, AT_YELLOW], loop: AT_YELLOW, plume: AT_YELLOW, base: BLACK },
    drum: { surf: 'brass', color: '#c9983a', hoops: [BLACK, AT_YELLOW] }, pole: { color: AT_YELLOW, spiral: BLACK, finial: 'spear' },
  },
  polish: {
    pack: { surf: 'fur', strap: WHITE }, rifles: false, fittings: 'steel', bands: true,
    sash: null, cockedHat: { cockade: [WHITE], loop: GOLD, plume: WHITE, base: PL_CRIMSON },
    drum: { surf: 'brass', color: '#c9983a', hoops: [PL_CRIMSON, WHITE] }, pole: { color: '#2b2723', finial: 'eagle', metal: PL_WHITE_METAL },
  },
  spanish: {
    pack: { surf: 'leather', strap: '#f4f1e9' }, rifles: false, fittings: 'brass', bands: true,
    sash: null, cockedHat: { cockade: ['#c0272d'], loop: WHITE, plume: '#c0272d', base: '#c0272d' },
    drum: { surf: 'brass', color: '#c9983a', hoops: ['#2a3c72', '#2a3c72'] }, pole: { color: '#7a4a24', finial: 'spear' },
  },
  bavarian: {
    pack: { surf: 'fur', strap: WHITE }, rifles: true, fittings: 'brass', bands: true,
    sash: { color: SILVER, stripe: BAVARIAN_BLUE }, cockedHat: null,
    drum: { surf: 'brass', color: '#c9983a', hoops: [WHITE, BAVARIAN_BLUE] }, pole: { color: '#e9e5da', spiral: BAVARIAN_BLUE, finial: 'spear' },
  },
  saxon: {
    pack: { surf: 'fur', strap: '#f4f1e9' }, rifles: true, fittings: 'brass', bands: false,
    sash: { color: SILVER, stripe: SX_CRIMSON }, cockedHat: { cockade: [WHITE], loop: WHITE, broad: true },
    drum: { surf: 'brass', color: '#c9983a', hoops: [SX_RED, WHITE] }, pole: { color: '#94683a', finial: 'spear' },
  },
  swedish: {
    pack: { surf: 'fur', strap: '#f4f1e9' }, rifles: true, fittings: 'brass', bands: true,
    sash: { color: SW_SILVER, stripe: null, belt: true }, cockedHat: { cockade: [SW_CORD], loop: SW_CORD, plume: SW_CORD, tall: true },
    drum: { surf: 'brass', color: '#c9983a', hoops: [SW_BLUE, SW_CORD] }, pole: { color: '#3d63a0', finial: 'spear' },
  },
  portuguese: {
    pack: { surf: 'fur', strap: '#f4f1e9' }, rifles: true, fittings: 'brass', bands: false,
    sash: { color: '#a51d30', stripe: null }, cockedHat: null,
    drum: { surf: 'paint', color: '#2f4b8c', hoops: ['#b3242c', '#b3242c'] }, pole: { color: '#7a4a24', finial: 'spear' },
  },
  danish: {
    pack: { surf: 'fur', strap: '#f4f1e9' }, rifles: true, fittings: 'brass', bands: false,
    sash: { color: NA_YELLOW, stripe: '#a51d30' }, cockedHat: null,
    drum: { surf: 'brass', color: '#c9983a', hoops: [DK_RED, DK_RED] }, pole: { color: '#94683a', finial: 'spear' },
  },
  neapolitan: {
    pack: { surf: 'fur', strap: WHITE }, rifles: false, fittings: 'steel', bands: true,
    sash: null, cockedHat: null,
    drum: { surf: 'brass', color: '#bd7a45', hoops: [WHITE, NA_AMARANTH] }, pole: { color: '#2b2723', finial: 'spear' },
  },
};

type CoreRiderBody = 'hussar' | 'chasseur';
/** Horse only one army has. */
type NationalRiderBody = 'lancer' | 'cossack';
export type RiderBody = CoreRiderBody | NationalRiderBody;

export interface RiderUniform {
  coat: string;
  facing: string;
  /** Hussar braiding across the dolman, or null. */
  braid: string | null;
  /** Fur-trimmed pelisse slung over the left shoulder, or null. */
  pelisse: { cloth: string; fur: string } | null;
  breeches: string;
  sash: string;
  headgear: 'busby' | 'colpack' | 'shako' | 'hussarshako' | 'oilskin' | 'kiwer' | 'papakha' | 'czapka' | 'crested' | 'raupenhelm' | 'bicorne' | 'swedishcap' | 'plainshako' | 'tarleton';
  hat?: HatTrim;
  /** The cords of the shako, where they are not white. */
  cords?: string;
  /** Busby / colpack bag colour. */
  bag: string;
  plume: string;
  /** The foot of the plume, where it is another colour. */
  plumeBase?: string;
  /** The body of a shako covered in coloured cloth, and the fur of a busby. */
  shako?: string;
  fur?: string;
  cloth: string;
  clothTrim: string;
  sheepskin: string | null;
  /** A closed coat in place of lapels: two rows of buttons in this colour (or one, down the middle), or null for hidden hooks. */
  buttons?: string | null;
  singleBreasted?: boolean;
  /** The coloured front of a jacket, edged with white. */
  plastron?: string;
  /** Overalls worn over the boots, with this stripe. */
  overalls?: string;
  /** Tall boots over the breeches, as every hussar without overalls wears. */
  boots?: boolean;
  /** Belts, gloves and scabbard, where they are not white, white and steel. */
  belts?: string;
  gloves?: string | null;
  scabbard?: string;
  shoulders?: FootUniform['shoulders'];
  /** Worsted wings standing over the epaulettes. */
  wings?: string;
  straps?: string;
  piping?: string;
  stock?: string;
  powdered?: boolean;
  /** The collar, where it differs from the cuffs. */
  collar?: string;
  /** The knots round a barrelled sash, where they are not of the braid's colour. */
  barrels?: string;
  /** The edges of a jacket's coloured front, where they are not white. */
  lapelEdge?: string;
  /** An edging round the shoulder straps, and along the belts. */
  strapEdge?: string;
  beltEdge?: string;
  /** The sabretache and its border, where it does not match the saddle cloth. */
  sabretache?: [string, string];
  /** The saddle cloth's border cut into points along its inner edge, and the cloth edge of a sheepskin where it is not red. */
  vandyked?: boolean;
  sheepskinEdge?: string;
}

const RIDER_UNIFORMS: Record<Nation, Record<CoreRiderBody, RiderUniform> & Partial<Record<NationalRiderBody, RiderUniform>>> = {
  british: {
    // British hussars: blue dolman and pelisse, white fur, white breeches.
    hussar: {
      coat: BRIT_NAVY, facing: WHITE, braid: GOLD, pelisse: { cloth: BRIT_NAVY, fur: WHITE },
      breeches: '#e4dfd2', sash: '#b02a20', headgear: 'busby', fur: '#4d3a2a', bag: BRIT_RED, plume: WHITE, plumeBase: FR_RED,
      cloth: BRIT_NAVY, clothTrim: GOLD, sheepskin: WHITE,
    },
    // Light dragoons (1812 pattern): blue jackets with buff facings, grey overalls.
    chasseur: {
      coat: BRIT_NAVY, facing: BRIT_BUFF, braid: null, pelisse: null, plastron: BRIT_BUFF,
      breeches: BRIT_GREY, sash: GOLD, headgear: 'shako', shako: '#2b3a63', bag: BRIT_BUFF, plume: WHITE,
      cloth: BRIT_NAVY, clothTrim: BRIT_BUFF, sheepskin: null,
      shoulders: { kind: 'epaulette', color: BULLION },
    },
  },
  french: {
    // French hussars: green dolman, scarlet pelisse and breeches, yellow braid.
    hussar: {
      coat: FR_GREEN, facing: FR_RED, braid: GOLD, pelisse: { cloth: FR_RED, fur: BLACK },
      breeches: FR_RED, sash: GOLD, headgear: 'busby', bag: FR_RED, plume: BLACK,
      cloth: FR_GREEN, clothTrim: GOLD, sheepskin: BLACK,
    },
    // Chasseurs à cheval: dark green with scarlet facings, fur colpack.
    chasseur: {
      coat: FR_GREEN, facing: FR_RED, braid: null, pelisse: null,
      breeches: FR_GREEN, sash: FR_RED, headgear: 'colpack', bag: FR_RED, plume: '#2f7a46',
      cloth: FR_GREEN, clothTrim: WHITE, sheepskin: null,
      shoulders: { kind: 'epaulette', color: '#2f7a46' }, wings: '#2f7a46',
    },
    // Polish Lancers of the Guard: dark blue kurtkas with crimson fronts, and square-topped czapkas.
    lancer: {
      coat: '#24315f', facing: PL_CRIMSON, braid: null, pelisse: null, plastron: PL_CRIMSON,
      breeches: '#24315f', sash: WHITE, headgear: 'czapka', bag: PL_CRIMSON, plume: WHITE,
      cloth: '#24315f', clothTrim: PL_CRIMSON, sheepskin: WHITE, overalls: PL_CRIMSON,
      shoulders: { kind: 'epaulette', color: WHITE },
    },
  },
  prussian: {
    // The Death's Head Hussars: black with white braid, a silver skull on the shako.
    hussar: {
      coat: '#2c2c31', facing: PR_RED, braid: WHITE, pelisse: { cloth: '#2c2c31', fur: WHITE },
      breeches: PR_GREY, sash: PR_RED, headgear: 'hussarshako', bag: BLACK, plume: WHITE,
      cloth: '#2c2c31', clothTrim: PR_RED, sheepskin: BLACK, overalls: PR_RED,
    },
    // Lithuanian Dragoons: cornflower blue with red collars, and carbines.
    chasseur: {
      coat: '#5c7ca4', facing: PR_RED, braid: null, pelisse: null,
      breeches: PR_GREY, sash: WHITE, headgear: 'oilskin', bag: BLACK, plume: WHITE,
      cloth: '#5c7ca4', clothTrim: PR_RED, sheepskin: WHITE,
      buttons: '#d2a947', shoulders: { kind: 'strap', color: '#5c7ca4' }, straps: PR_RED,
    },
  },
  russian: {
    // The Akhtyrka Hussars: brown dolman and pelisse, yellow braid, blue breeches.
    hussar: {
      coat: '#70482c', facing: RU_YELLOW, braid: RU_YELLOW, pelisse: { cloth: '#70482c', fur: BLACK },
      breeches: '#33508f', sash: '#33508f', headgear: 'kiwer', bag: BLACK, plume: WHITE,
      cloth: '#33508f', clothTrim: RU_YELLOW, sheepskin: BLACK,
    },
    // The Nezhin Mounted Yegers: green from collar to overalls, piped in turquoise, with carbines.
    chasseur: {
      coat: RU_GREEN, facing: RU_GREEN, braid: null, pelisse: null,
      breeches: '#2f4a37', sash: WHITE, headgear: 'kiwer', bag: BLACK, plume: '#4f8a57',
      cloth: RU_GREEN, clothTrim: RU_TURQUOISE, sheepskin: BLACK,
      buttons: SILVER, overalls: RU_TURQUOISE,
      shoulders: { kind: 'strap', color: RU_GREEN }, straps: RU_TURQUOISE, piping: RU_TURQUOISE,
    },
    // Don Cossacks: long blue coats, fur caps with a red bag, and the lance.
    cossack: {
      coat: '#2d3d66', facing: '#2d3d66', braid: null, pelisse: null,
      breeches: '#2d3d66', sash: RU_RED, headgear: 'papakha', bag: RU_RED, plume: WHITE,
      cloth: '#2d3d66', clothTrim: RU_RED, sheepskin: null,
      buttons: null, overalls: RU_RED, belts: BLACK, gloves: null, scabbard: '#33291f',
      shoulders: { kind: 'strap', color: '#2d3d66' }, piping: RU_RED,
    },
  },
  austrian: {
    // The Hessen-Homburg Hussars: parrot green over red breeches, laced in yellow, with sky-blue shakos.
    hussar: {
      coat: AT_PARROT, facing: AT_PARROT, braid: AT_YELLOW, pelisse: { cloth: AT_PARROT, fur: BLACK },
      breeches: AT_RED, sash: AT_YELLOW, headgear: 'hussarshako', shako: AT_SKY, hat: { cockade: [BLACK, AT_YELLOW] }, bag: BLACK, plume: AT_YELLOW, plumeBase: BLACK,
      cloth: AT_RED, clothTrim: AT_YELLOW, sheepskin: BLACK,
    },
    // O'Reilly's Chevauxlegers: white coats faced in red, grey overalls, and the crested helmet.
    chasseur: {
      coat: AT_WHITE, facing: AT_RED, braid: null, pelisse: null,
      breeches: '#8b8e94', sash: '#f4f1e9', headgear: 'crested', hat: { crest: AT_YELLOW }, bag: BLACK, plume: AT_YELLOW,
      cloth: AT_RED, clothTrim: AT_YELLOW, sheepskin: WHITE,
      buttons: '#d2a947', singleBreasted: true, overalls: AT_RED, shoulders: { kind: 'strap', color: AT_WHITE }, straps: AT_RED,
    },
  },
  polish: {
    // The 10th Hussars: navy laced with gold, crimson collars, a silver and crimson sash.
    hussar: {
      coat: PL_NAVY, facing: PL_CRIMSON, braid: GOLD, pelisse: { cloth: PL_NAVY, fur: BLACK },
      breeches: '#7d8086', sash: PL_CRIMSON, headgear: 'hussarshako', hat: { cockade: [WHITE] }, bag: BLACK, plume: BLACK,
      cloth: PL_CRIMSON, clothTrim: GOLD, sheepskin: BLACK, overalls: PL_CRIMSON,
    },
    // The 4th Chasseurs à cheval: green faced in crimson, a red plume over the white eagle.
    chasseur: {
      coat: PL_GREEN, facing: PL_CRIMSON, braid: null, pelisse: null,
      breeches: PL_GREEN, sash: WHITE, headgear: 'shako', hat: { eagle: true }, cords: FR_RED, bag: BLACK, plume: FR_RED,
      cloth: PL_GREEN, clothTrim: PL_CRIMSON, sheepskin: WHITE,
      buttons: '#d2a947', singleBreasted: true, overalls: PL_CRIMSON, shoulders: { kind: 'epaulette', color: '#4f8a4a' },
    },
  },
  spanish: {
    // The Hussars of María Luisa: red dolmans laced in white, sky-blue pelisses and breeches.
    hussar: {
      coat: SP_RED, facing: SP_SKY, braid: WHITE, pelisse: { cloth: SP_SKY, fur: BLACK },
      breeches: SP_SKY, sash: SP_SKY, headgear: 'hussarshako', hat: { cockade: ['#c0272d'] }, bag: BLACK, plume: '#c0272d', plumeBase: '#c0272d',
      cloth: SP_SKY, clothTrim: WHITE, sheepskin: BLACK,
    },
    // The King's Dragoons: yellow coats faced in red, tall boots, and white-laced cocked hats.
    chasseur: {
      coat: SP_YELLOW, facing: SP_RED, braid: null, pelisse: null, plastron: SP_RED,
      breeches: SP_YELLOW, sash: '#f4f1e9', headgear: 'bicorne', hat: { lace: WHITE }, bag: BLACK, plume: '#c0272d',
      cloth: SP_YELLOW, clothTrim: SP_RED, sheepskin: null, boots: true, shoulders: { kind: 'strap', color: SP_YELLOW }, straps: SP_RED,
    },
  },
  bavarian: {
    // The hussars, raised as volunteers in 1813: cornflower blue from collar to boots, laced in white and trimmed with black fur, under a black shako.
    hussar: {
      coat: BV_BLUE, facing: BV_BLUE, braid: WHITE, pelisse: { cloth: BV_BLUE, fur: BLACK },
      breeches: BV_BLUE, sash: WHITE, headgear: 'hussarshako', hat: { cockade: [WHITE, BAVARIAN_BLUE, WHITE] }, bag: BLACK, plume: WHITE, plumeBase: BAVARIAN_BLUE,
      cloth: BV_BLUE, clothTrim: WHITE, sheepskin: BLACK,
    },
    // The 2nd Chevaulegers, the King's: dark green with red fronts, tall boots and the Raupenhelm.
    chasseur: {
      coat: BV_GREEN, facing: BV_RED, braid: null, pelisse: null, plastron: BV_RED,
      breeches: WHITE, sash: WHITE, headgear: 'raupenhelm', bag: BLACK, plume: WHITE, plumeBase: BAVARIAN_BLUE,
      cloth: BV_GREEN, clothTrim: WHITE, sheepskin: WHITE, boots: true, shoulders: { kind: 'strap', color: BV_GREEN }, straps: BV_RED,
    },
  },
  saxon: {
    // The Hussar Regiment: light blue with black collars and cuffs, laced in white, a crimson and white sash, and the shako given it in 1806.
    hussar: {
      coat: SX_SKY, facing: BLACK, braid: WHITE, pelisse: { cloth: SX_SKY, fur: BLACK },
      breeches: '#e4dfd2', sash: SX_CRIMSON, headgear: 'hussarshako', hat: { cockade: [WHITE] }, bag: BLACK, plume: WHITE, plumeBase: WHITE,
      cloth: '#35619f', clothTrim: WHITE, sheepskin: BLACK,
    },
    // Prince Clemens's Chevaulegers: red coats faced in light green, white breeches in tall boots, and yellow-edged cocked hats.
    chasseur: {
      coat: SX_RED, facing: SX_LIGHT_GREEN, braid: null, pelisse: null, plastron: SX_LIGHT_GREEN,
      breeches: '#e4e1d7', sash: '#f4f1e9', headgear: 'bicorne', hat: { lace: SX_YELLOW, cocked: { plume: WHITE, base: BLACK, tall: true } }, bag: BLACK, plume: WHITE,
      cloth: SX_RED, clothTrim: SX_YELLOW, sheepskin: null, boots: true, shoulders: { kind: 'strap', color: SX_RED }, straps: SX_LIGHT_GREEN, stock: SX_STOCK, powdered: true,
    },
  },
  swedish: {
    // Mörner's Hussars, of Skåne: dark blue braided in yellow, buff breeches, a yellow sash with light blue knots, and a tall black cap with no peak.
    hussar: {
      coat: SW_BLUE, facing: SW_CORD, collar: SW_BLUE, piping: SW_CORD, braid: SW_CORD, pelisse: { cloth: SW_BLUE, fur: '#8a7863' },
      breeches: '#d9bf7c', sash: SW_CORD, barrels: '#8db4d8', headgear: 'swedishcap', hat: { shako: { bands: SW_CORD } }, cords: '#b3242c', bag: BLACK, plume: '#dcd9d0',
      cloth: SW_BLUE, clothTrim: SW_CORD, sheepskin: null, belts: SW_CORD,
    },
    // The Light Dragoons of Småland: blue piped in yellow, buff breeches, and the lion of their province on a golden shield.
    chasseur: {
      coat: SW_BLUE, facing: SW_CORD, braid: null, pelisse: null,
      breeches: '#d9bf7c', sash: '#c9b474', barrels: '#7f86a0', headgear: 'swedishcap', hat: { shield: '#b3242c' }, cords: SW_CORD, bag: BLACK, plume: '#dcd9d0',
      cloth: SW_BLUE, clothTrim: SW_CORD, sheepskin: null, boots: true, belts: '#dcb65a', shoulders: { kind: 'strap', color: SW_BLUE }, straps: SW_BLUE, strapEdge: SW_CORD,
    },
  },
  portuguese: {
    // The horse of the Legion of Light Troops: sky blue with black collars and cuffs, braided in yellow, under a green plume.
    hussar: {
      coat: PT_SKY, facing: BLACK, braid: PT_YELLOW, pelisse: { cloth: PT_SKY, fur: BLACK },
      breeches: PT_WHITE, sash: '#a51d30', headgear: 'tarleton', hat: { band: BLACK }, bag: BLACK, plume: PT_GREEN, plumeBase: PT_GREEN,
      cloth: PT_SKY, clothTrim: PT_YELLOW, sheepskin: null,
    },
    // The 1st Cavalry, of Alcântara: dark blue with white collars and cuffs, white breeches in tall boots, and a crested helmet with a red plume.
    chasseur: {
      coat: PT_BLUE, facing: PT_WHITE, braid: null, pelisse: null, buttons: '#d2a947', singleBreasted: true,
      breeches: PT_WHITE, sash: '#f4f1e9', headgear: 'tarleton', hat: { band: PT_BLUE }, bag: BLACK, plume: '#c0272d', plumeBase: '#c0272d',
      cloth: PT_BLUE, clothTrim: WHITE, sheepskin: null, boots: true, shoulders: { kind: 'strap', color: PT_BLUE }, straps: PT_BLUE, strapEdge: PT_WHITE,
    },
  },
  danish: {
    // The Hussar Regiment: light blue dolmans under carmine pelisses, laced in white, brown belts, and a tall shako bound with white tape.
    hussar: {
      coat: '#74a9d4', facing: DK_CARMINE, piping: WHITE, braid: WHITE, pelisse: { cloth: DK_CARMINE, fur: BLACK },
      breeches: '#c4ac80', sash: '#b3242c', headgear: 'plainshako', hat: { cockade: ['#d4d8dc', '#b3242c'], shako: { bands: WHITE, slash: WHITE } }, cords: '#b3242c', bag: BLACK, plume: WHITE,
      cloth: DK_CARMINE, clothTrim: DK_SKY, vandyked: true, sheepskin: null, belts: '#7a5434', sabretache: [DK_SKY, DK_CARMINE],
    },
    // The Light Dragoons of Funen: short red jackets with light blue fronts, dark blue overalls striped in red, and crested helmets with a light blue turban.
    chasseur: {
      coat: DK_RED, facing: DK_SKY, braid: null, pelisse: null, plastron: DK_SKY, lapelEdge: DK_STRAW,
      breeches: DK_NAVY, sash: '#f4f1e9', headgear: 'tarleton', hat: { band: DK_SKY, tip: '#c0272d' }, bag: BLACK, plume: WHITE, plumeBase: WHITE,
      cloth: DK_RED, clothTrim: WHITE, sheepskin: null, overalls: '#c0272d', shoulders: { kind: 'strap', color: DK_RED }, straps: DK_SKY, strapEdge: DK_STRAW,
    },
  },
  neapolitan: {
    // The Horse Velites of the Guard: white dolmans and amaranth pelisses braided in yellow, amaranth breeches, and shakos covered in amaranth cloth.
    hussar: {
      coat: NA_WHITE, facing: NA_AMARANTH, piping: NA_YELLOW, braid: NA_YELLOW, pelisse: { cloth: NA_AMARANTH, fur: BLACK },
      breeches: NA_AMARANTH, overalls: NA_YELLOW, boots: true, sash: NA_YELLOW, barrels: NA_AMARANTH, headgear: 'plainshako',
      hat: { base: '#b02a5c', cockade: [WHITE, NA_AMARANTH], shako: { body: NA_AMARANTH, bands: NA_YELLOW, shield: BRASS, rim: true } }, bag: BLACK, plume: WHITE,
      cloth: NA_AMARANTH, clothTrim: NA_YELLOW, sheepskin: null, belts: NA_OCHRE, beltEdge: WHITE,
    },
    // The Light Horse: sky blue faced in amaranth, blue trousers with a double stripe, and a white sheepskin edged with blue points.
    chasseur: {
      coat: NA_SKY, facing: NA_AMARANTH, braid: null, pelisse: null, plastron: NA_AMARANTH, lapelEdge: NA_AMARANTH,
      breeches: NA_SKY, sash: '#f4f1e9', headgear: 'plainshako', hat: { tip: '#b02a5c', cockade: [WHITE, NA_AMARANTH], shako: { shield: BRASS, stays: true } }, bag: BLACK, plume: WHITE,
      cloth: NA_SKY, clothTrim: NA_AMARANTH, sheepskin: WHITE, sheepskinEdge: NA_SKY, overalls: NA_AMARANTH, shoulders: { kind: 'strap', color: NA_SKY }, straps: NA_SKY, strapEdge: NA_AMARANTH,
    },
  },
};

export const riderUniform = (n: Nation, body: RiderBody): RiderUniform => RIDER_UNIFORMS[n][body] ?? RIDER_UNIFORMS[n].chasseur;

/** The stripes of the camp's tents and the HQ marquee: an army's coat, or where that is white, a colour of its flags or facings. */
export const ARMY_COAT: Record<Nation, string> = { british: BRIT_RED, french: FR_BLUE, prussian: PR_BLUE, russian: RU_GREEN, austrian: '#d0a136', polish: PL_CRIMSON, spanish: SP_RED, bavarian: BV_BLUE, saxon: SX_LIGHT_GREEN, swedish: '#2f62a8', portuguese: PT_BROWN, danish: DK_RED, neapolitan: NA_AMARANTH };

/** Gun carriages: British blue-grey, French Gribeauval olive, Prussian light blue, Russian apple green, Austrian ochre, Polish dark olive, Spanish cobalt grey, Bavarian light grey, Saxon dark grey, Swedish greenish blue, Portuguese mid grey, Danish red, Neapolitan light blue. */
export const CARRIAGE: Record<Nation, string> = { british: '#5b6b79', french: '#5d6b3a', prussian: '#4d6f8e', russian: '#4a7040', austrian: '#b08a3a', polish: '#4f5f3c', spanish: '#6f8db4', bavarian: '#a3b1bb', saxon: '#4f4e4b', swedish: '#4a7480', portuguese: '#7d8288', danish: '#a03a2e', neapolitan: '#648cab' };

/** The bands and straps of a gun carriage, where they are not iron left black: the Saxons' were brass yellow, and the Danes' painted yellow. */
export const CARRIAGE_FITTINGS: Partial<Record<Nation, string>> = { saxon: '#c9983a', danish: '#d0a136' };
