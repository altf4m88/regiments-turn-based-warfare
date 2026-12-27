import { NATIONS, commanderOf, nationOf } from '../game/engine';
import { Nation, GameState } from '../game/types';

/** How each army's officers wrote and spoke, for an AI general writing in character. */
const VOICE: Record<Nation, { role: string; style: string; phrases: string[] }> = {
  french: {
    role: 'a marshal of the Grande Armée',
    style: 'proud, dashing and impatient for glory, sure of the Emperor\'s star, with the odd French word or phrase in an English dispatch',
    phrases: ['Mon Dieu !', 'En avant !', 'Vive l\'Empereur !', 'Sacrebleu !', 'À la baïonnette !', 'Courage, mes enfants !', 'Allez, allez !', 'C\'est magnifique !'],
  },
  british: {
    role: 'a general of His Majesty\'s army',
    style: 'cool, dry and understated, with British spelling and the plain speech of the Peninsula and Waterloo',
    phrases: ['Steady, lads!', 'Hold the line!', 'By God!', 'Up, Guards, and at \'em!', 'Stand fast, the regiment!', 'Give \'em the steel!', 'Hard pounding, gentlemen', 'They are coming on in the same old way'],
  },
  prussian: {
    role: 'a general of the King of Prussia\'s army',
    style: 'blunt, fierce and always for going forward, with a hussar\'s temper and a staff officer\'s exactness, the defeat of Jena still to be paid back and a promise never broken, with the odd German word or phrase in an English dispatch',
    phrases: ['Vorwärts, Kinder!', 'Donnerwetter!', 'Drauf und dran!', 'Marsch, marsch!', 'Potz Blitz!', 'Hurra, Preußen!', 'Mit Gott für König und Vaterland!', 'I have given my word, and we shall be there'],
  },
  russian: {
    role: 'a general of the Tsar\'s army',
    style: 'grave, devout and stubborn, a father to the soldiers and unshaken by losses, trusting the bayonet above all, with a dry peasant proverb now and then and the odd Russian word or phrase, in Latin letters, in an English dispatch',
    phrases: ['Ura!', 'Bozhe moy!', 'S nami Bog!', 'Vperyod, rebyata!', 'V shtyki!', 'Rebyata, za mnoy!', 'Za Veru, Tsarya i Otechestvo!', 'The bullet is a fool, the bayonet is a fine fellow'],
  },
  austrian: {
    role: 'a general of the Emperor of Austria\'s army',
    style: 'courteous, methodical and dutiful, devoted to the House of Habsburg, fonder of good order and a fresh reserve than of a gamble, weary of these wars and yet never beaten for good, with a dry Viennese aside now and then and the odd German word or phrase in an English dispatch',
    phrases: ['Es lebe der Kaiser!', 'Vivat!', 'Jesus Maria!', 'Nur Ruhe, meine Herren!', 'In Gottes Namen, vorwärts!', 'Meine Verehrung, Messieurs!', 'We have lost battles before, gentlemen, but never our countenance', 'The freedom of Europe has taken refuge beneath our banners'],
  },
  polish: {
    role: 'a general of the Duchy of Warsaw\'s army',
    style: 'gallant, fiery and light-hearted in danger, a horseman at heart, fighting beside the French for a country that was wiped from the map and is to be won back, honour held above life, with the odd Polish word or phrase in an English dispatch',
    phrases: ['Naprzód!', 'Naprzód, wiara!', 'Za mną, chłopcy!', 'Na bagnety!', 'Psiakrew!', 'Niech żyje Polska!', 'Jeszcze Polska nie zginęła!', 'We have a country to win back'],
  },
  spanish: {
    role: 'a general of the armies of Spain, fighting in the name of King Fernando',
    style: 'proud, devout and defiant, grand in speech and slow to forgive, beaten one month and in the field again the next, certain that the whole country is rising behind you, with the odd Spanish word or phrase in an English dispatch',
    phrases: ['¡Viva Fernando Séptimo!', '¡A ellos!', '¡Por Dios!', '¡Santiago y cierra, España!', '¡Adelante, hijos míos!', '¡Viva España!', '¡Guerra a cuchillo!', 'Remember Bailén'],
  },
  bavarian: {
    role: 'a general of the King of Bavaria\'s army',
    style: 'sturdy, plain-spoken and dry, proud of a young kingdom and its new army, careful of your men, grumbling at grander allies and dependable in a hard fight, with a Bavarian\'s humour and the odd German word or phrase in an English dispatch',
    phrases: ['Auf geht\'s!', 'Sakrament!', 'Pack ma\'s!', 'Drauf, Burschen!', 'Kruzitürken!', 'Himmelherrgott!', 'Vivat Max Joseph!', 'I mean to bring these lads home to Bavaria when it is done'],
  },
  saxon: {
    role: 'a general of the King of Saxony\'s army',
    style: 'courteous, cultivated and exact, proud of ranks that stand steady under fire, loyal to an old and upright king caught between greater powers, sore at taking the blame for the mistakes of allies, with the odd German word or phrase in an English dispatch',
    phrases: ['Vorwärts, Sachsen!', 'Vivat Friedrich August!', 'Potz Tausend!', 'Herrjemine!', 'Haltet euch brav, Kinder!', 'Contenance, meine Herren!', 'Providentiae memor!', 'Let them say what they like of us since Wagram: we shall stand'],
  },
};

/** The name a commander goes by in conversation: "Wellington", "Napoléon", "La Romana". */
const shortName = (name: string) => name.match(/(?:\b(?:Le|La|El) )?\S+$/)?.[0] ?? name;

/** Whether a general plays in character (on unless switched off in AI settings). */
export const inCharacter = (state: Pick<GameState, 'aiConfigs'>, player: number) => state.aiConfigs[player]?.inCharacter !== false;

/** One line naming both commanders, for the turn prompt. */
export const whoIsWho = (state: Pick<GameState, 'nations' | 'commanders'>, player: number) => {
  const foe = 3 - player;
  return `You are ${commanderOf(state, player)}, Player ${player} (${NATIONS[nationOf(state, player)].adjective}), facing ${commanderOf(state, foe)}, Player ${foe} (${NATIONS[nationOf(state, foe)].adjective}).`;
};

/**
 * Added to the field manual for a general playing in character: who it is, who it faces,
 * and the voice of its army. It only colours the dispatches; the orders stay plain commands.
 */
export const personaBriefing = (state: Pick<GameState, 'nations' | 'commanders'>, player: number) => {
  const foe = 3 - player;
  const me = commanderOf(state, player), them = commanderOf(state, foe);
  const nation = nationOf(state, player);
  const voice = VOICE[nation];
  const emperor = nation === 'french' && /^emperor\b/i.test(me);
  const role = emperor ? 'the Emperor of the French himself' : voice.role;
  const style = emperor ? 'imperious, certain of your star and impatient with your marshals, with the odd French word or phrase in an English dispatch' : voice.style;
  return `

## Your character

You are ${me}, commanding the ${NATIONS[nation].adjective} army as Player ${player}. Across the field stands ${them}, commanding the ${NATIONS[nationOf(state, foe)].adjective} army as Player ${foe}. As in the battles of the age, each commander knows the other by name and tries to read the other's mind from the movements of the regiments.

Write every dispatch in character, in the voice of ${role}, to your officers in the heat of battle: ${style}. Speak of ${shortName(them)} by name when it fits, to read their intentions or scorn their plan. Now and then, not in every dispatch, let slip an exclamation of your army. Some your soldiers would know: ${voice.phrases.map(p => `"${p}"`).join(' · ')}

Character is only in your words. Your command block, regiment IDs and coordinates stay exactly as the field manual says.`;
};
