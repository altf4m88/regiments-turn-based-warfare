import { DOCTRINES, doctrineOf, nationOf } from '../game/engine';
import { ArmyDoctrine, GameState, Nation } from '../game/types';

/** The same words for every army, or each army's own. */
type Advice = string | Partial<Record<Nation, string>>;
const adviceFor = (a: Advice, nation: Nation) => (typeof a === 'string' ? a : a[nation] ?? '');

/** How to fight with each army, for an AI general commanding it. */
const PLAYBOOK: Record<Exclude<ArmyDoctrine, 'balanced'>, Advice> = {
  cavalry: `You command four hussar and two chasseur regiments, but only four line battalions, one light battalion and a single gun. Your strength is speed, not weight of fire: fight a war of movement.
- Every turn, send your horse round the enemy's flanks, along the roads where you can. Hussars have 6 MP and strike adjacent targets; chasseurs have 6 MP and carbines with range 3.
- Hunt what cavalry kills best: light infantry (hussars deal ×2.5), guns, and line infantry caught in the flank or rear (hussars deal ×2). Never charge the front of a line or a square.
- Threaten the enemy's Command Center and supply nodes to pull his line apart, and take the center when the way is open.
- Your thin line is the anvil: hold the approaches to the center with it and let the horse do the killing. Avoid long firefights against massed line and guns; you will lose them.
- If the enemy forms squares, ride away and let your gun and line infantry shoot them: a square cannot move.`,
  light: `You command five light infantry battalions and two chasseur regiments ahead of four line battalions, with one gun and one hussar regiment. Fight a skirmishing battle: bleed the enemy before you close with him.
- Light infantry fire at range 3 in any direction, and enemy line infantry cannot fire back at them or at your chasseurs. Harass his lines every turn.
- Fight from forests (+50% defense) and villages (+40% for infantry), and move into them early.
- Keep your skirmishers away from enemy hussars, which deal ×2.5 to light infantry: screen them with your line or chasseurs, and pull them back when horse comes near.
- Spread out to cover the approaches to the center and the supply nodes. Once the enemy is worn down, your line infantry advances to take and hold the center.`,
  artillery: `You command four guns behind five line battalions, with two light battalions and one hussar regiment. Fight a battle of attrition: let the guns break the enemy before he can close.
- Guns have range 8. Site them a few tiles behind your line with a clear field of fire over the center and its approaches, and palisade those that will hold a position.
- Fire every gun every turn at whatever is in range, above all squares (double damage) and the regiments closest to your line.
- Hold a line in front of the guns, two tiles apart and entrenched where you mean to stand, so the enemy has to cross the killing ground to reach you.
- Your weakness is cavalry: you have a single hussar regiment. Keep the guns out of reach of enemy horse, and be ready to form squares.
- Attrition is not passivity: the center still decides the battle. Move the guns up step by step to cover it, then take and hold it with your line.`,
  guard: `You command three grenadier regiments with five line battalions, one light battalion, a single gun and one hussar regiment. Fight a battle of assault: the grenadiers are the finest infantry in the field, and they win it at close quarters.
- Grenadiers that attack an adjacent enemy throw grenades and charge. It deals about 340 to a line regiment from the front and about 500 from the flank, no cover protects against it, and only the survivors fight back. Get them adjacent, facing the target, and charge every turn.
- They are only ordinary shots at range 2, so do not leave them trading volleys. March them up behind your line or through cover, and send them in together against one part of his line.
- Until they strike, keep them away from his guns, light infantry and chasseurs, which hurt them without reply, and from hussars on their flank. Your light infantry, gun and hussars are there to drive those off.
- Use them on the regiments that hold the center or its approaches, above all entrenched ones and those in woods and villages. Then let line infantry take over the ground while the grenadiers move on to the next.
- You cannot easily replace them (750 supply each, three at most), so do not spend them on a hopeless attack.`,
  national: {
    british: `You command two regiments of Royal Marines and a Rocket Troop with seven line battalions, two light battalions, one hussar and one chasseur regiment, but no cannon. You have the longer line; use it, and use the ground.
- Royal Marines fight as line infantry, and they cross a river for 1 MP a tile and fight in it without the usual −20%. The river runs from north to south across the field, so it is a road only they can use: send both up it together, out of the way of his line, and come out on his flank or behind him with the bayonet.
- The Rocket Troop has range 5 and fires in any direction, but each salvo does anything from nothing to 2.5 times its normal damage: about 65 to a line regiment on average, up to about 130. Fire it every turn, never rely on one salvo, and aim for squares (double damage). It has 4 MP, so keep it just behind your line, and never within reach of his horse.
- It is your only artillery. Do not trade shots with his cannon at range 6 to 8, where they outrange you: close with him, take the center early with your line, and hold it.`,
    french: `You command two regiments of Polish Lancers and two of the Young Guard with four line battalions, two light battalions, one hussar regiment and a single gun. Fight an aggressive battle: your line is thin, and your best regiments are made to attack.
- Polish Lancers charge like hussars, and a square gives no protection against them: about 125 to a line regiment from the front or in square, and about 250 in the flank. A square's fire costs them about 165 men of their 400, so finish a square that is already shaken, and otherwise go for flanks. They have no bonus against light infantry; leave those to your hussars.
- The Young Guard fires in any direction at range 2, and charges with the bayonet when it attacks an adjacent enemy, without having to turn first. With 4 MP it keeps ahead of the line: use it to reach a flank and strike the same turn, and to hunt skirmishers, which it can answer. It cannot form square or block a gap, so keep it away from his hussars.
- If he forms squares, your gun deals them double damage and your lancers ride at them. He has no safe answer to your horse, so keep it threatening him everywhere.
- Your four line battalions cannot hold a long front. Keep them together round the center.`,
    prussian: `You command six regiments of Landwehr and two of Volunteer Jäger with four line battalions, two guns and one hussar regiment. You have more regiments than anyone; use their numbers, get close, and win hand to hand.
- The Landwehr fires poorly (about 90 to a line regiment at range 2) but fights hand to hand almost as hard as line infantry (about 160, and 240 in the flank). Do not let it stand and trade volleys: march it up through cover or behind your line, and charge. It forms squares, blocks gaps and entrenches like line infantry.
- Line infantry and Landwehr standing next to a regiment of Volunteer Jäger, diagonals included, deal 15% more damage in every fight. Keep each of the two in the middle of an attack, one step behind the front, with as many battalions beside it as you can. Two of them beside the same battalion count once.
- Volunteer Jäger also skirmish like light infantry: range 3 in any direction, and enemy line infantry cannot fire back. Keep them away from his hussars, which deal ×2.5 to them.
- Landwehr is cheap: 240 supply, with no limit. Replace losses every turn you can afford it, and keep the tiles round your Command Center clear for them.
- You have one hussar regiment and two guns. Let the guns soften the place you mean to break, and be ready to form squares when his horse comes.`,
    russian: `You command two Position Batteries and two regiments of Don Cossacks with six line battalions, two light battalions and one hussar regiment. Build the battle round the big guns, and let the Cossacks trouble him everywhere else.
- A Position Battery has range 8 and hits half as hard again as a cannon (about 70 to a line regiment). At range 1 or 2 it fires canister for double damage: about 140 from the front, 210 in the flank, 280 to a square. It has only 1 MP, so each turn it moves one tile (two along a road), or turns, or fires, or puts up palisades. Bring both up early beside your line until they cover the center, and then stay and fire every turn.
- They cannot get away, so never leave them alone: keep line infantry on both sides of them, and dare him to come into canister range.
- Don Cossacks have 7 MP and charge adjacent enemies, but strike lightly: about 75 to a line regiment from the front and 155 in the flank, and nothing to speak of against a square. Use them on flanks, on guns and on regiments already broken, to seize supply nodes, and to threaten his Command Center.
- Cossacks you call up need not arrive at your Command Center: \`spawn cossacks <x>:<y>\` brings them in on the left or right edge of the map (x 0 or 19), more than 3 tiles from every enemy and outside his 4 home rows. The state lists the tiles open now. They cost 330 supply and at most four may be in the field; bring them in level with his flank or behind his line, where they act next turn.`,
  },
};

/** What to expect from each enemy army, and how to answer it. */
const COUNTER: Record<Exclude<ArmyDoctrine, 'balanced'>, Advice> = {
  cavalry: 'a cavalry corps: six regiments of horse and a thin line. Expect hussars round your flanks: keep your line infantry in pairs two tiles apart, cover your light infantry and guns, and form squares when horse comes close. His thin line is weak against steady musketry and your guns.',
  light: 'a light division: five skirmisher battalions and mounted rifles. Your line infantry cannot fire back at skirmishers, so answer them with your own light infantry, your guns and above all your hussars (×2.5 against light infantry), and drive them out of the woods and villages.',
  artillery: 'a grand battery: four guns behind a strong line. Do not stand in squares in front of it or trade fire at long range; close quickly, go for the guns from the flanks with cavalry, and charge the line that shields them with the bayonet.',
  guard: 'a Guard corps: three grenadier regiments (IDs like p2-g1) with a solid line, but one gun and little horse. An adjacent grenadier regiment will throw grenades and charge for about 340 men, about 500 in the flank, and neither earthworks nor cover will save you. Wear them down before they arrive, with guns, light infantry and chasseurs, which they cannot answer, and hit their flanks with hussars. If one does come adjacent, several regiments should attack it at once rather than wait for its charge.',
  national: {
    british: 'a British National corps: two regiments of Royal Marines (IDs like p1-m1), a Rocket Troop (p1-r1) and a long line of seven battalions, but no cannon. The marines cross rivers for 1 MP a tile and fight in them without a penalty, so watch the river: they will come up it onto your flank. The rockets have range 5 and may do nothing or do terrible harm; ride them down with cavalry, and do not stand in squares near them. Your cannon outrange everything he has.',
    french: 'a French National corps: two regiments of Polish Lancers (IDs like p2-la1), two of the Young Guard (p2-yg1) and a thin line of four battalions with one gun. Squares do not protect you from the lancers, though they still give them full fire: against lancers, face them, keep your flanks covered by other regiments, and shoot them on the way in. The Young Guard fires in any direction and charges, but it cannot form square, so send your hussars at it. His line is short: press it hard.',
    prussian: 'a Prussian National corps: six regiments of Landwehr (IDs like p2-lw1), two of Volunteer Jäger (p2-vj1), four line battalions, two guns and one hussar regiment. The Landwehr fires poorly but fights hand to hand almost as hard as line infantry, so shoot it down at range 2 or more as it comes on, and strike it before it can charge you. Line infantry and Landwehr next to Volunteer Jäger hit 15% harder: ride those down first with hussars (×2.5 against them). He has little horse, so his flanks are open to yours.',
    russian: 'a Russian National corps: two Position Batteries (IDs like p2-pb1), two regiments of Don Cossacks (p2-co1), six line battalions, two light battalions and one hussar regiment. The batteries outrange everything but cannon and fire canister for double damage at range 1 or 2, but they move one tile a turn: go round them, take them in the flank with cavalry, or keep out of their range, and never form a square in front of them. New Cossacks can ride in on the left or right edge of the map, more than 3 tiles from your regiments and outside your 4 home rows, so watch both edges, do not leave guns or supply nodes unguarded there, and keep a regiment by your Command Center.',
  },
};

/**
 * Added to the field manual for an AI general when either side has chosen a special army:
 * how to fight with its own, and what to expect from the enemy's. Nothing is added when
 * both sides field combined arms, so those games keep the standard prompts.
 */
export const doctrineBriefing = (state: Pick<GameState, 'doctrines' | 'nations'>, player: number) => {
  const mine = doctrineOf(state, player), theirs = doctrineOf(state, 3 - player);
  let text = '';
  if (mine !== 'balanced') text += `\n\n## Your army: ${DOCTRINES[mine].name}\n\n${adviceFor(PLAYBOOK[mine], nationOf(state, player))}`;
  if (theirs !== 'balanced') text += `\n\n## The enemy army\n\nThe enemy fields ${adviceFor(COUNTER[theirs], nationOf(state, 3 - player))}`;
  return text;
};
