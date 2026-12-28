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
  mode: Exclude<FormationMode, 'column' | 'square'>;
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
  grenzer: { rank: 'line', figures: 21, mode: 'line', speed: 1.9, glyph: '◢', bearer: 'bearer', officer: 'officer', drummer: 'drummer' },
  cavalry_battery: { rank: 'gunner', figures: 4, mode: 'battery', speed: 2.4, glyph: '⊙', pieces: ['field'] },
  krakusi: { rank: 'hussar', figures: 6, mode: 'loose', speed: 3.6, glyph: '⚔' },
  cuirassiers: { rank: 'hussar', figures: 6, mode: 'squadron', speed: 3.2, glyph: '◈' },
  garrochistas: { rank: 'hussar', figures: 6, mode: 'loose', speed: 3.6, glyph: '»' },
  guerrilleros: { rank: 'light', figures: 10, mode: 'skirmish', speed: 2.1, glyph: '¤', officer: 'lightOfficer' },
  dragoons: { rank: 'hussar', figures: 6, mode: 'squadron', speed: 3.4, glyph: '✪' },
  mountain_riflemen: { rank: 'light', figures: 10, mode: 'skirmish', speed: 2.1, glyph: '▲', officer: 'lightOfficer' },
  garde_du_corps: { rank: 'hussar', figures: 6, mode: 'squadron', speed: 3.4, glyph: '♛' },
  zastrow_cuirassiers: { rank: 'hussar', figures: 6, mode: 'squadron', speed: 3.2, glyph: '❖' },
  finnish_infantry: { rank: 'line', figures: 24, mode: 'line', speed: 1.7, glyph: '≡', bearer: 'bearer', officer: 'officer', drummer: 'drummer' },
  horse_battery: { rank: 'gunner', figures: 4, mode: 'battery', speed: 2.4, glyph: '◎', pieces: ['field'] },
  lusitanian_legion: { rank: 'line', figures: 21, mode: 'line', speed: 1.9, glyph: '↔︎', officer: 'officer', drummer: 'drummer' },
  ordenanca: { rank: 'light', figures: 18, mode: 'line', speed: 1.8, glyph: '♣︎' },
  gunboats: { rank: 'gunner', figures: 4, mode: 'battery', speed: 1.6, glyph: '≈', pieces: ['field'] },
  ski_battalion: { rank: 'light', figures: 10, mode: 'skirmish', speed: 2.5, glyph: '❄︎', officer: 'lightOfficer' },
  real_africano: { rank: 'line', figures: 24, mode: 'line', speed: 1.7, glyph: '♜', bearer: 'bearer', officer: 'officer', drummer: 'drummer' },
  guards_of_honour: { rank: 'hussar', figures: 6, mode: 'squadron', speed: 3.4, glyph: '✧' },
};

/** What a man carries by his part in the regiment. A gunner's tool goes by his place at the gun instead. */
const CARRIES: Record<FootPart, FootWeapon | null> = {
  ranker: 'musket', skirmisher: 'rifle', officer: 'sword', bearer: 'colour', drummer: null, gunner: null,
};

/** Those who carry something else. */
const OWN_ARMS: Partial<Record<FootKind, FootWeapon>> = { landwehr: 'oldmusket' };

export const footWeapon = (kind: FootKind) => OWN_ARMS[kind] ?? CARRIES[footPart(kind)];

/** The weapon each kind of horseman fights with, which decides his drill too. */
export const RIDER_ARMS: Record<RiderBody, Exclude<RiderWeapon, 'guidon'>> = {
  hussar: 'sabre', chasseur: 'carbine', lancer: 'lance', cossack: 'lance',
};
