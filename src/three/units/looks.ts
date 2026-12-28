import { UnitType } from '../../game/types';
import { GunPiece } from '../models/gunModels';
import { FootWeapon } from '../models/soldierModels';
import { FootKind, FootPart, RiderBody, footPart } from '../models/uniforms';
import { RiderWeapon } from '../models/horseModels';
import { FormationMode } from './formations';

/** How a kind of regiment is drawn: who stands in it, how it forms up and moves, and its mark on the label. */
export interface Look {
  /** Its rank and file (in a band where no two dressed alike, each kind in turn), and how many figures stand for a full regiment. */
  rank: FootKind | RiderBody | FootKind[];
  figures: number;
  /** How it stands when it is not on the march; infantry of the line can also form a square. */
  mode: Exclude<FormationMode, 'column' | 'square' | 'limbered'>;
  /** How fast it crosses open ground, in world units a second. */
  speed: number;
  glyph: string;
  /** Who goes with the men on foot, and how each is dressed. */
  bearer?: FootKind;
  officer?: FootKind;
  drummer?: FootKind;
  /** What its men carry, each in turn, where they were not all armed alike. */
  arms?: FootWeapon[];
  /** The guns it serves, from its right to its left. */
  pieces?: GunPiece[];
  /** Horse artillery: a team draws its gun, and its gunners ride horses of their own or the gun itself. */
  gunners?: 'mounted' | 'seated';
  /** Horse that rode without a guidon: behind a horse's tail on a pike, or with nothing at all. */
  standard?: 'horsetail' | 'none';
  /** The colours of its horses (by number in HORSE_COATS), where they were matched; else they are mixed, bays above all. */
  horses?: number[];
}

export const LOOKS: Record<UnitType, Look> = {
  line_infantry: { rank: 'line', figures: 24, mode: 'line', speed: 1.7, glyph: '▬', bearer: 'bearer', officer: 'officer', drummer: 'drummer' },
  grenadiers: { rank: 'grenadier', figures: 21, mode: 'line', speed: 1.7, glyph: '✹', bearer: 'grenadierBearer', officer: 'grenadierOfficer', drummer: 'grenadierDrummer' },
  light_infantry: { rank: 'light', figures: 12, mode: 'skirmish', speed: 2.1, glyph: '⋯', officer: 'lightOfficer' },
  cannon: { rank: 'gunner', figures: 4, mode: 'battery', speed: 1.4, glyph: '●', pieces: ['field'] },
  hussars: { rank: 'hussar', figures: 6, mode: 'squadron', speed: 3.4, glyph: '⚔' },
  chasseurs: { rank: 'chasseur', figures: 6, mode: 'loose', speed: 3.4, glyph: '➶' },
  lancers: { rank: 'lancer', figures: 6, mode: 'squadron', speed: 3.4, glyph: '⚑' },
  young_guard: { rank: 'youngGuard', figures: 18, mode: 'line', speed: 2.0, glyph: '★', officer: 'officer', drummer: 'drummer' },
  marines: { rank: 'marine', figures: 21, mode: 'line', speed: 1.7, glyph: '⚓︎', bearer: 'marineBearer', officer: 'marineOfficer' },
  rockets: { rank: 'rocketeer', figures: 4, mode: 'battery', speed: 2.0, glyph: '☄' },
  landwehr: { rank: 'landwehr', figures: 21, mode: 'line', speed: 1.7, glyph: '✚', bearer: 'landwehrBearer', officer: 'landwehrOfficer' },
  volunteer_jaeger: { rank: 'volunteerJaeger', figures: 11, mode: 'skirmish', speed: 2.1, glyph: '⁘', officer: 'lightOfficer' },
  cossacks: { rank: 'cossack', figures: 6, mode: 'loose', speed: 3.6, glyph: '➹' },
  position_battery: { rank: 'gunner', figures: 8, mode: 'twinbattery', speed: 1.1, glyph: '◉', pieces: ['heavy', 'unicorn'] },
  grenzer: { rank: 'grenzer', figures: 21, mode: 'line', speed: 1.9, glyph: '◢', bearer: 'grenzerBearer', officer: 'grenzerOfficer', drummer: 'grenzerDrummer' },
  cavalry_battery: { rank: 'gunner', figures: 4, mode: 'horsebattery', speed: 2.4, glyph: '⊙', pieces: ['wurst'], gunners: 'seated', horses: [0] },
  krakusi: { rank: 'krakus', figures: 6, mode: 'loose', speed: 3.6, glyph: '↯', standard: 'horsetail' },
  cuirassiers: { rank: 'cuirassier', figures: 6, mode: 'squadron', speed: 3.2, glyph: '◈', horses: [0, 0, 1] },
  garrochistas: { rank: 'garrochista', figures: 6, mode: 'loose', speed: 3.6, glyph: '»', standard: 'none', horses: [3, 0, 1, 0, 3, 2] },
  guerrilleros: { rank: ['guerrillero', 'guerrilleroBlue', 'guerrilleroShirt'], figures: 10, mode: 'skirmish', speed: 2.1, glyph: '¤', officer: 'guerrilleroChief', arms: ['oldmusket', 'oldmusket', 'blunderbuss', 'musket'] },
  dragoons: { rank: 'dragoon', figures: 6, mode: 'squadron', speed: 3.4, glyph: '✪' },
  mountain_riflemen: { rank: ['mountainVolunteer', 'mountaineer', 'mountainVolunteer', 'mountaineerGrey'], figures: 10, mode: 'skirmish', speed: 2.1, glyph: '▲', officer: 'mountainOfficer' },
  garde_du_corps: { rank: 'gardeDuCorps', figures: 6, mode: 'squadron', speed: 3.4, glyph: '♛', horses: [2] },
  zastrow_cuirassiers: { rank: 'zastrow', figures: 6, mode: 'squadron', speed: 3.2, glyph: '❖', horses: [2] },
  finnish_infantry: { rank: 'finn', figures: 24, mode: 'line', speed: 1.7, glyph: '≡', bearer: 'finnBearer', officer: 'finnOfficer', drummer: 'finnDrummer' },
  horse_battery: { rank: 'horseGunner', figures: 4, mode: 'horsebattery', speed: 2.4, glyph: '◎', pieces: ['field'], gunners: 'mounted', horses: [0, 1, 0, 2, 1] },
  lusitanian_legion: { rank: 'legionary', figures: 21, mode: 'line', speed: 1.9, glyph: '↔︎', officer: 'legionOfficer', drummer: 'legionDrummer' },
  ordenanca: { rank: ['levyman', 'levymanCap', 'levymanFleece', 'levyman', 'levymanCap', 'levymanFleece', 'levymanCap'], figures: 18, mode: 'line', speed: 1.8, glyph: '♣︎', arms: ['musket', 'pike', 'pike', 'musket', 'scythe', 'pike', 'pike'] },
  // Her oarsmen, in whatever they came in; the gun's crew are seamen of the navy. A boat never forms up, and Gunboat draws her.
  gunboats: { rank: ['oarsman', 'oarsmanRed', 'oarsmanBlue'], figures: 12, mode: 'battery', speed: 1.6, glyph: '≈', officer: 'boatOfficer' },
  ski_battalion: { rank: 'skier', figures: 10, mode: 'skirmish', speed: 2.5, glyph: '❄︎', officer: 'skiOfficer' },
  real_africano: { rank: 'africano', figures: 24, mode: 'line', speed: 1.7, glyph: '♜', bearer: 'africanoBearer', officer: 'africanoOfficer', drummer: 'africanoDrummer' },
  guards_of_honour: { rank: 'guardOfHonour', figures: 6, mode: 'squadron', speed: 3.4, glyph: '✧' },
};

/** What a man carries by his part in the regiment. A gunner's tool goes by his place at the gun instead. */
const CARRIES: Record<FootPart, FootWeapon | null> = {
  ranker: 'musket', skirmisher: 'rifle', irregular: 'oldmusket', officer: 'sword', bearer: 'colour', drummer: null, gunner: null,
};

/** Those who carry something else. */
const OWN_ARMS: Partial<Record<FootKind, FootWeapon>> = { landwehr: 'oldmusket', mountaineer: 'rifle', mountaineerGrey: 'rifle' };

export const footWeapon = (kind: FootKind) => OWN_ARMS[kind] ?? CARRIES[footPart(kind)];

/** The weapon each kind of horseman fights with, which decides his drill too. */
export const RIDER_ARMS: Record<RiderBody, Exclude<RiderWeapon, 'guidon'>> = {
  hussar: 'sabre', chasseur: 'carbine', lancer: 'lance', cossack: 'lance',
  krakus: 'lance', cuirassier: 'broadsword', garrochista: 'lance', dragoon: 'sabre', gardeDuCorps: 'broadsword', zastrow: 'broadsword', guardOfHonour: 'sabre',
  horseGunner: 'sabre', driver: 'sabre',
};
