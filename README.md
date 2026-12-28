# Regiments | Turn Based Line-infantry Warfare
It's kinda mix of chess and Total War mechanics, you move your Regiments per turn, manage supply and capture points.
This game specifically made to be playable by Large-Language Model, my purpose is to study LLM tactical awareness and how LLM compete strategically to achieve desired objectives with resource in mind.

# Game modes
On the start screen, choose the army each player commands, one of thirteen: British, French, Prussian, Russian, Austrian, Polish (the Duchy of Warsaw), Spanish (as in 1808), Bavarian, Saxon, Swedish (as in 1808), Portuguese, Danish (the kingdom of Denmark and Norway) or Neapolitan (King Joachim Murat's). Then choose a mode. Any two different armies can meet; choosing the one the other side holds swaps the two.

- **Manual Play**: you command both armies, taking turns at the same screen.
- **Human vs AI**: you command one army and an AI general commands the other. In the dialog that opens, choose your side (Player 1 in the south moves first; Player 2 in the north moves second) and the general's provider, model and thinking level. On its turn the general moves by itself: you can watch, select regiments to inspect them and use the CLI's information commands (`ls`, `status` and so on), but your orders wait until your turn. Facing a human, the general is held to account for every regiment: each reply shows it a roll call of the regiments it has not used yet (`ls idle`), and its `end` is refused while any remain unless it orders them to `hold`, up to its fifth and last reply. AI Gameplay keeps the generals unassisted, so model comparisons stay clean. In 3D the camera stays on your side of the field and follows the enemy's moves.
- **AI Gameplay**: an AI general commands each army, and you watch.

**Commanders.** Each army is led by a named general: General Wellington, Emperor Napoléon, Marshal Blücher, Marshal Kutuzov, Archduke Charles, Prince Poniatowski, General Castaños, General Wrede, General Thielmann, General Adlercreutz, General Silveira, King Frederik or King Joachim unless you choose otherwise. On the start screen, type any name for each army's commander, or roll another marshal or general of the period (Picton, Hill, Uxbridge… for the British; Ney, Davout, Soult, Murat… for the French; Gneisenau, Yorck, Zieten… for the Prussians; Bagration, Barclay, Platov… for the Russians; Schwarzenberg, Radetzky, Klenau… for the Austrians; Dąbrowski, Chłopicki, Kozietulski… for the Poles; Palafox, La Romana, El Empecinado… for the Spaniards; Deroy, Raglovich, Crown Prince Ludwig… for the Bavarians; Le Coq, Zeschau, Funck… for the Saxons; Döbeln, Sandels, Crown Prince Karl Johan… for the Swedes; Lecor, Gomes Freire, Sepúlveda… for the Portuguese; Ewald, Peymann, Prince Christian August… for the Danes; Guglielmo Pepe, Filangieri, Colletta… for the Neapolitans). Names are kept in this browser and appear in the turn banner, the header, the AI's dispatches, the battle report and the records. When an AI general's turn begins, the banner shows the commander's bust and names its model with its provider's logo, e.g. *Marshal Ney is thinking with Claude Sonnet 5.5*. The hundred and four historical commanders have portraits, cropped from public-domain paintings and prints on Wikimedia Commons (Lawrence's Wellington, David's Napoléon, Gérard's Ney and Murat, and others; credits in `src/assets/portraits/README.md`); a name you type yourself is drawn as an officer's silhouette in the army's colours.

**Your own generals.** Tap a commander's portrait on the start screen to give them a picture of your choosing, a painting or a photo: pick or drop the file, drag it and zoom to frame the head and shoulders in the circle, and save. The portrait is kept in this browser under the general's name (up to 24 of them, as 256×256 JPEGs), and appears everywhere the general does: the turn banner, the dispatch bubble, AI settings and the battle report. It replaces the game's portrait for a historical commander until you remove it, and generals you made are offered again in the name list for their army. Pictures never leave the browser.

**Armies.** Below each commander, choose the army they field. They all cost about the same at reinforcement prices (5,040 to 5,160 supply), so none is simply stronger; they play differently. The same kind of regiment is equally strong in every nation's service. Every army also has a National corps, built round the two kinds of regiment only it can raise.

| Army | Order of battle | Plays as |
| :--- | :--- | :--- |
| Combined arms | 6 line · 2 light · 2 guns · 2 hussars · 1 chasseur (13 regiments, 8,700 men) | The standard army, deployed as before |
| National corps (British) | 2 Royal Marines · 1 Rocket Troop · 7 line · 2 light · 1 hussar · 1 chasseur (14, 10,950) | A long line that holds the front while the marines come up the river |
| National corps (French) | 2 Polish Lancers · 2 Young Guard · 4 line · 2 light · 1 gun · 1 hussar (12, 7,950) | Attack: lancers no square can stop, and the Young Guard pressing on ahead of a thin line |
| National corps (Prussian) | 6 Landwehr · 2 Volunteer Jäger · 4 line · 2 guns · 1 hussar (15, 10,800) | Numbers: a mass of militia that comes to close quarters, with volunteers to hearten it |
| National corps (Russian) | 2 Position Batteries · 2 Don Cossacks · 6 line · 2 light · 1 hussar (13, 8,880) | Heavy guns that crush whatever comes near, and Cossacks who can turn up on either flank |
| National corps (Austrian) | 3 Grenzer · 2 Cavalry Batteries · 6 line · 1 light · 1 hussar (13, 9,850) | Defence: guns that gallop to wherever they are needed, and earthworks that no bayonet can clear |
| National corps (Polish) | 3 Krakusi · 14th Cuirassiers · 6 line · 2 light · 1 gun (13, 8,930) | Horse against horse: hunt down the enemy's cavalry, then charge his line through his cannon fire |
| National corps (Spanish) | 2 Garrochistas · 3 Guerrilleros · 7 line · 1 gun · 1 hussar (14, 9,810) | A war of raids: live off the enemy's supply, and charge twice wherever he shows a flank |
| National corps (Bavarian) | 2 Bavarian Dragoons · 2 Mountain Riflemen · 6 line · 1 light · 1 gun · 1 chasseur (13, 8,950) | A hunt for guns: every battery the dragoons ride down pays for a new regiment of the line |
| National corps (Saxon) | Garde du Corps · Zastrow Cuirassiers · 7 line · 2 light · 1 gun · 1 hussar (13, 9,550) | One heavy blow: horse that rides over earthworks, and takes whole regiments prisoner once they are worn down |
| National corps (Swedish) | 3 Finnish Infantry · 2 Wendes Horse Batteries · 5 line · 2 light · 1 hussar (13, 9,900) | Attrition: silence the enemy's guns, then outlast his line |
| National corps (Portuguese) | 3 Lusitanian Legion · 4 Ordenança · 4 line · 2 light · 1 gun · 1 chasseur (15, 11,500) | The most men of all: a line right across the map, and a village levy in ambush in the woods ahead of it |
| National corps (Danish) | 2 Gunboats · 2 Ski Battalions · 6 line · 2 light · 1 hussar (13, 8,920) | The river: heavy guns that sail along it and skirmishers who walk straight across, but no field guns |
| National corps (Neapolitan) | 2 Real Africano · 2 Guards of Honour · 5 line · 2 light · 1 gun · 1 chasseur (13, 9,550) | Storming hills, villages and depots, with horse close behind to cover the flanks |
| Guard corps | 3 grenadiers · 5 line · 1 light · 1 gun · 1 hussar (11, 8,550) | Assault: grenadiers storm the center with grenade and bayonet, if they survive the approach |
| Cavalry corps | 4 line · 1 light · 1 gun · 4 hussars · 2 chasseurs (12, 7,150) | Swift flanking: the horse rides round the flanks for guns, skirmishers and exposed lines |
| Light division | 4 line · 5 light · 1 gun · 1 hussar · 2 chasseurs (13, 8,350) | A skirmishing battle from woods and villages, out of reach of line musketry |
| Grand battery | 5 line · 2 light · 4 guns · 1 hussar (12, 7,200) | Attrition: guns break the enemy as it crosses the killing ground before an entrenched line |

**National regiments.** Each army can raise two kinds of regiment that no other army can, as reinforcements in any battle or in its National corps:

| Regiment | Army | Supply | What only it does |
| :--- | :--- | :---: | :--- |
| Polish Lancers | French | 600 (at most 2) | Squares give no protection against them |
| Young Guard | French | 480 (at most 3) | Fires in any direction, and charges with the bayonet without turning first |
| Royal Marines | British | 360 (at most 2) | Cross rivers for 1 MP and fight in them without a penalty |
| Rocket Troop | British | 540 (at most 1) | Wildly unreliable: each salvo does anything from nothing to 2.5 times its normal damage |
| Landwehr | Prussian | 240 | Cheap and unlimited: fires poorly, but fights hand to hand as hard as line infantry, man for man |
| Volunteer Jäger | Prussian | 390 (at most 2) | Line infantry and Landwehr next to them deal 15% more damage |
| Don Cossacks | Russian | 330 (at most 4) | Arrive as reinforcements on the left or right edge of the map, away from the enemy and his home rows |
| Position Battery | Russian | 750 (at most 2) | Double damage at 1 or 2 tiles, but only 1 MP a turn |
| Grenzer | Austrian | 360 (at most 4) | Their earthworks protect them from the bayonet too; only grenades reach them there |
| Cavalry Battery | Austrian | 690 (at most 2) | A gun that moves 4 tiles a turn, and takes half damage from any enemy on the next tile |
| Krakusi | Polish | 420 (at most 3) | Deal 60% more damage to cavalry, attacking or hitting back |
| 14th Cuirassiers | Polish | 690 (at most 1) | Cannon and all other artillery do them half damage |
| Garrochistas | Spanish | 480 (at most 2) | Attack twice a turn, but take the enemy's full return fire |
| Guerrilleros | Spanish | 330 (at most 3) | Take the supply of every enemy depot within 4 tiles of them, and of his Command Center |
| Bavarian Dragoons | Bavarian | 510 (at most 2) | Deal 50% more damage to guns and rockets, and capture a battery they destroy for 300 supply |
| Mountain Riflemen | Bavarian | 390 (at most 2) | Shoot 4 tiles from a hill instead of 3 |
| Garde du Corps | Saxon | 600 (at most 1) | Earthworks give no protection against them |
| Zastrow Cuirassiers | Saxon | 660 (at most 1) | Infantry that their charge leaves with less than a third of its strength lays down its arms |
| Finnish Infantry | Swedish | 390 (at most 3) | Its losses do not weaken it until half its men are gone |
| Wendes Horse Battery | Swedish | 660 (at most 2) | A gun that moves 4 tiles a turn, and does double damage to guns, rockets and gunboats |
| Lusitanian Legion | Portuguese | 390 (at most 3) | With another line regiment it closes a gap of two tiles, where others close one |
| Ordenança | Portuguese | 210 | Cheap and unlimited: weak in the open, but nobody hits back when it attacks from woods or a hill |
| Gunboats | Danish | 630 (at most 2) | Heavy guns that sail the river and pass under its bridges, out of reach of cavalry and bayonets |
| Ski Battalion | Danish | 420 (at most 2) | Crosses hills and rivers for 1 MP a tile |
| Real Africano | Neapolitan | 360 (at most 2) | Hills, villages, depots and the Command Center give no cover from it |
| Guards of Honour | Neapolitan | 510 (at most 2) | Neither they nor any regiment beside them can be taken in the flank |

Don Cossacks and Gunboats choose where they arrive: press their button under *Reinforcements* and then pick one of the tiles marked on the map (Esc or **Cancel** stops). On the command line, `spawn cossacks 0:9` names the tile. `spawn cossacks` alone brings them to the Command Center, and `spawn gunboats` alone brings them as far up the river as they may arrive: in your own half of the map, more than 3 tiles from every enemy regiment.

An AI general gets a short briefing on how to fight with its army, and a note on how to answer the enemy's. When both sides field combined arms nothing is added, so standard games keep the standard prompts and comparisons between models stay valid. The choice is kept per army in this browser, like the commander; a rematch keeps each side's army, and the report and the records name them.

Each AI dispatch appears as a speech bubble from its general over the top right of the map, beside the HUD: three lines at first, **Read full dispatch** for the rest. **−** minimises it to a tab (remembered, with a dot when a new dispatch arrives) and **×** closes it until the next one. The last dispatch stays up during your turn so you can read it; every dispatch is kept in the HUD's *Strategic Archive*.

AI generals play **in character**: each knows its own name and its opponent's, and writes its dispatches in the voice of its army, a French marshal with the odd *Mon Dieu !* or *En avant !*, a British general with a dry *Steady, lads!*, a Prussian with a blunt *Vorwärts, Kinder!*, a Russian with a grave *S nami Bog!*, an Austrian with a courteous *Nur Ruhe, meine Herren!*, a Pole with a fiery *Naprzód, wiara!*, a Spaniard with a defiant *¡Viva Fernando Séptimo!*, a Bavarian with a dry *Auf geht's!*, a Saxon with a long-suffering *Herrjemine!*, a Swede with a stern *Gå på!*, a Portuguese with a devout *Valha-me Deus!*, a Dane with a dry *Rolig, Børn!*, a Neapolitan with a theatrical *San Gennaro, aiutaci!*. Napoléon, King Joachim, King Frederik and Crown Prince Karl Johan speak as the rulers they were. The persona only colours the dispatches; orders are the same commands. Each general has an *In character* switch in AI settings; turn it off to send the neutral prompts, for example when comparing models. The Claude and Gemini logos come from [Simple Icons](https://simpleicons.org), and the OpenAI, OpenRouter and model makers' logos from [Lobe Icons](https://github.com/lobehub/lobe-icons) (see `src/assets/providers/`).

**On a phone or tablet.** On a narrow screen, or a phone held sideways, the header shrinks to one line (view, AI settings and abandon move into its ⋮ menu). The Intel and HUD panels slide over the map from a command bar at the bottom, which also carries the selected regiment's orders (turn, entrench, square, palisade) and End Turn. In 3D, drag to pan, pinch to zoom, twist with two fingers to rotate, and double-tap to focus.

**Map codes.** Every battlefield comes from a map code such as `K7QM2X`, shown on the start screen with a preview, and in the Tactical HUD during the battle. The same code always generates the same map, so you can replay it, share it, or compare generals on it. Leave the code as it is for a new random map, roll another with **New map**, or type one in.

**Battle statistics.** The *Casualties* panel shows each army's regiments and men standing and lost as the battle goes on. When a battle ends, a report shows:
- who won and how;
- each side's general, regiments and men standing and lost, reinforcements raised, attacks (and bayonet charges), supply earned, turns holding the Capture Point, and orders the game rejected;
- a chart of each army's strength turn by turn, with a table view;
- the earlier battles on the same map.

From the report you can export it all as JSON (with the generals' dispatches), or start a rematch on the same map. **Rematch, swap sides** gives each general the other army's starting position and turn order while it keeps its own army, which is the fair way to compare two generals on an asymmetric map. Finished battles are kept in this browser.

**Records and leaderboard.** *Records & leaderboard* on the start screen (or *Leaderboard* in a battle report) opens every finished battle kept in this browser, filtered by mode and by rules version. It has three tabs:
- **Leaderboard**: each general (an AI model at a thinking level, or you) with an Elo rating (everyone starts at 1500), won–lost, swapped-side maps (won from both ends, or split one each), win rates as Player 1 and as Player 2, men lost and killed per battle, and turns to win. Battles with the same general on both sides, including human against human, are not ranked. It also shows how often Player 1, who moves first, wins.
- **Head to head**: each pair of generals' score and swapped-side maps.
- **History**: every battle, with a button to replay its map or delete it.

Records only compare battles fought under the current rules (`RULES_VERSION` in `src/game/engine.ts`, bumped whenever combat, economy or AI rules change); switch to *All rules* to include older ones. Nothing leaves your browser: **Export** saves the records as JSON, **Import** merges a file from another browser (battles already present are skipped), and **Clear all** deletes them.

**Pause AI** in the header stops the AI generals once the current turn ends. If an AI general's turn fails, for example because of a missing key, an API error or a rate limit, the battle waits for you: **Retry AI turn** runs it again from where it stopped, and so does saving new settings in *AI Settings*.

# AI Generals
In *AI Settings*, each AI player's general runs on **Gemini** (Google), **Claude** (Anthropic), **GPT** (OpenAI), or one of many models on **OpenRouter**, so you can pit any of them against another:

| Provider | Models | Key |
| :--- | :--- | :--- |
| Gemini | Gemini 3.8 Flash (`gemini-3.8-flash`) | [Google AI Studio](https://aistudio.google.com), or Vertex AI |
| Claude | Claude Sonnet 5.5 (`claude-sonnet-5-5`, default), Claude Opus 5.5 (strongest), Claude Haiku 5.5 (fastest and cheapest) | [Claude Platform](https://platform.claude.com) |
| OpenAI | GPT-6.1 Sol (`gpt-6.1-sol`, default), GPT-6 Astra (strongest), GPT-6 Luna (fastest and cheapest) | [OpenAI Platform](https://platform.openai.com) |
| OpenRouter | GLM 5.3 (`z-ai/glm-5.3`, default), Llama 4 Maverick, Muse Spark 1.3, Gemma 4 31B, DeepSeek V4 Pro, Qwen3.8 Max, Kimi K3, Mistral Large 4, gpt-oss-120b, Nemotron 3 Ultra, Grok 4.7, MiniMax M3, or any other model by its OpenRouter ID | [OpenRouter](https://openrouter.ai/keys) |

Each player also picks a thinking level: Low, Medium (the default) or High. It is sent as Gemini's thinking level, which Gemini 3.8 Flash requires, as Claude's effort, or as the reasoning effort of GPT and OpenRouter models. Higher levels plan more carefully, but turns take longer and cost more. Some OpenRouter models take only some levels (GLM 5.3 offers Low and High), and the menu shows just those; Gemma 4 and MiniMax M3 reason with no levels to choose, and Llama 4 Maverick does not reason.

Requests go straight from the browser to Google, Anthropic, OpenAI or OpenRouter, using the player's own key. Because the key sits in the browser, use a dedicated key with a spending limit. On Claude, the game caches the instructions and the turn so far between a turn's requests. If Claude Sonnet 5.5 or Opus 5.5 declines a request, Anthropic's server-side fallback tries another model in the same call. A general whose request is still declined ends its turn, and the battle log says why.

GPT generals use OpenAI's Responses API with nothing stored at OpenAI (`store: false`): the game resends the turn so far with the model's encrypted reasoning, so each reply in a turn builds on the reasoning before it, as Claude's does. OpenRouter generals use its Chat Completions API and pass back the reasoning blocks the model returns. The OpenRouter list is a selection of capable models from several makers, most with open weights; pick *Another OpenRouter model…* to type any ID from [openrouter.ai/models](https://openrouter.ai/models), such as a `:free` variant. Smaller models may struggle to give valid orders. In the banner, the records and the leaderboard, an OpenRouter general shows its maker's logo (Meta, Z.ai, Gemma…) rather than OpenRouter's. Which providers serve a model, and what they do with your prompts, follows your OpenRouter account settings.


# 3D Battlefield
The battle now plays out on a fully 3D field (toggle **3D / 2D** in the header; 3D is the default). It is a view over the exact same engine: rules, the CLI and the AI generals are unchanged, and everything is generated procedurally in code with no model, texture or audio files.

**The map.** The 20×20 tile map becomes a continuous landscape with rolling hills, wooded copses, villages with churches and garden walls, a river that winds across the field (stone bridges wherever the road crosses it), and dirt roads lined with poplars beyond the battlefield. Each army's headquarters (a manor, tents, an artillery park and horse lines) sits behind its command centre. Supply depots have wagons and crates and fly their owner's banner. At the capture point, one brazier is lit for every turn it has been held.

**The regiments.** Napoleonic miniatures, about half a unit tall, in period uniforms. British regiments wear red coats, with rifle-green Rifles and blue Royal Artillery and hussars. French regiments wear imperial blue, with chamois-collared voltigeurs and green hussars and chasseurs à cheval. Prussian regiments wear dark blue with covered shakos and rolled greatcoats, with green Jäger, black Death's Head hussars and Lithuanian dragoons. Russian regiments wear dark green with tall black plumes, with Pavlovsky grenadiers in mitre caps, brown Akhtyrka hussars and green Mounted Yegers.
- Austrian regiments wear white coats and black leather helmets with a yellow crest, with Hungarian grenadiers in sky-blue breeches, pike-grey Jäger in *Corsican* hats, Hessen-Homburg hussars in parrot green, white-coated Chevauxlegers and gunners in roe-deer brown.
- Polish regiments wear navy with white lapels and square-topped *czapkas* with a silver eagle, with bearskinned grenadiers, yellow-plumed voltigeurs, the blue 10th Hussars and green mounted chasseurs.
- Spanish regiments wear the white coats, red lapels and bicornes of 1808, with grenadiers whose tall fur caps trail an embroidered red bag, Volunteers of Catalonia in braided green, the red María Luisa hussars and dragoons in yellow.
- Bavarian regiments wear cornflower blue under the crested *Raupenhelm*, as in 1808 and 1809, with the red-plumed grenadiers of the King's Leib Regiment in white-laced lapels, green light battalions and Chevaulegers, and blue hussars, who were raised only in 1813.
- Saxon regiments wear the white coats, white-edged cocked hats and powdered hair of 1806, kept until the reform of 1810, with the red Life Grenadier Guard in bearskins, *Schützen* in light green facings and plumes, light-blue hussars, Prince Clemens's Chevaulegers in red, and green-coated gunners whose dark grey carriages have brass fittings.
- Swedish regiments wear the short blue and yellow jackets of 1808 under tall round hats turned up beneath a stiff yellow plume, with the red-faced Life Grenadiers in pleated black crests, Finnish Jägers in grey and green, Mörner's Hussars and the Småland Light Dragoons in blue and yellow, and gun carriages painted blue-green.
- Portuguese regiments wear dark blue under the *barretina* of 1806, a cap with a tall false front, with grenadiers fringed in blue and white, the Caçadores in brown corded with yellow, the sky-blue hussars of the Legion of Light Troops, and the Alcântara Cavalry in dark blue and crested helmets.
- Danish regiments wear the short red jackets, light blue lapels and dark blue trousers of 1808, with the Royal Foot Guard in bearskins, the Schleswig Jägers in dark green, light-blue hussars, red light dragoons in crested helmets, and red gun carriages with yellow fittings. Some of the line are Norwegian regiments.
- Neapolitan regiments wear the white and amaranth of King Joachim Murat's army of 1811 to 1815, with the Guard Grenadiers in blue and bearskins, light infantry in bright blue with green epaulettes, the Horse Velites in white and amaranth, bright blue Cavalleggeri, and light blue gun carriages.

Every regiment carries flags of its army's pattern with its own colour worked into them, such as Austria's double eagle bordered with flames, Poland's white eagle on crimson, Spain's ragged cross of Burgundy, the Bavarian lozenges, the Saxon arms on their royal mantle, the arms of Sweden's provinces, the shield of Portugal, the corner flames of Denmark and the chequered border of Murat's Naples. Team colours across the 2D and 3D views follow the army: British red, French blue, Prussian black, Russian green, Austrian amber, Polish amaranth, Spanish yellow, Bavarian sky blue, Saxon sea green, Swedish ultramarine, Portuguese terracotta, Danish plum and Neapolitan rose.

How each arm fights and looks:
- Line infantry stand in three ranks with their colours (painted with each regiment's own `standardColor`), an officer and a drummer.
- Light infantry deploy in a loose skirmish chain.
- Gunners crew their field pieces.
- Royal Marines wear scarlet faced with blue and black round hats; the Young Guard, tall-plumed shakos and red shoulder straps.
- The Rocket Troop, in crested helmets, serves a light car with a rack of Congreve rockets and no barrel at all.
- Polish Lancers ride in crimson-fronted jackets and square-topped *czapkas*, a crimson and white pennon on every lance.
- The Landwehr turns out in long blue coats and soft caps with a white metal cross; the Volunteer Jäger, in hunting green and field caps, with a blanket roll and a game bag.
- Don Cossacks ride in long blue coats and fur caps with a red bag, with long red lances.
- A Position Battery serves two pieces, a long 12-pounder and a short, wide-mouthed unicorn, each with its own crew.
- Grenzer wear black-brown jackets, light blue breeches and black belts, with a sprig of oak on the shako; a Cavalry Battery's gunners sit astride a padded bench on the trail of their gun, which goes into action with its team close behind.
- Krakusi ride in navy and crimson with round crimson caps and lances, behind a horsetail on a pike; the 14th Cuirassiers, in iron breastplates and crested helmets with a black mane.
- Garrochistas ride in hide jackets, broad hats and leather chaps, with the long pole they herd bulls with; Guerrilleros, in pointed hats, red sashes and whatever coats and muskets they came by, follow a chief.
- Bavarian Dragoons wear white faced with red under the *Raupenhelm*; the Mountain Riflemen mix volunteer Jäger in green and yellow with mountaineers in loden and leather breeches.
- The Saxon Garde du Corps rides black horses in straw-yellow coats laced with blue; Zastrow's Cuirassiers, in white and yellow under a black breastplate that leaves their backs bare.
- Finnish Infantry wears grey with blue lapels and a tall round hat; the Wendes Horse Battery's gunners ride beside their blue-green gun.
- The Lusitanian Legion wears rifle green edged in white; the Ordenança turns out in its village clothes, with muskets, pikes and a scythe or two.
- Gunboats are an open boat with a heavy gun in the bow, eight oarsmen, four gunners and an officer in the stern, under the split naval flag of Denmark. The Ski Battalion marches in short green jackets and a cap with the Norwegian lion, skis on its back.
- The Real Africano, first raised from the Black Pioneers of the French army, wears brown faced with scarlet; the Guards of Honour, scarlet looped with white and yellow *czapkas*.
- Hussars ride in busbies and pelisses, chasseurs carry carbines, and each squadron has a guidon.

The number of figures tracks each regiment's strength. Shakos, crossbelts, lapels, packs and saddlery are modelled, and wool, leather, walnut, brass, steel and horsehide each have their own surface. Faces are left plain on purpose, since the men are seen from afar. Figures switch to simpler models with distance; zoom right in to inspect a regiment.

**The animations.**
- Line infantry march in column and deploy back into line, and they form a two-rank hollow square in box formation.
- Men and horses are jointed: soldiers march, make ready, present, prime, ram and shoulder arms, and horses walk and gallop.
- Line volleys ripple down the ranks. Each musket flashes at the pan and the muzzle, and the smoke is lit by the sun and by the flashes, rolls out, drifts and frays. The target returns fire.
- Cannon recoil, and the round shot arcs, grazes and bounces through its target. The crew stop their ears as it fires, then heave the gun back into line, sponge and ram.
- Hussars charge in with sabres raised and cut left and right. Their blades leave a gleam in the air and strike sparks. Then they wheel back.
- Polish Lancers couch their lances for the charge, thrust home, and ride right up to the bayonets of a square.
- Cossacks called up on a flank ride in from beyond the edge of the map.
- The Landwehr club their muskets and lay about them with the butt.
- A Position Battery's two guns fire one after the other, with ball at long range and a spray of canister close to.
- Rockets leave the rack one after another in a gout of flame and arc over on trails of smoke, each drifting off the line of fire in its own way, to burst among the enemy or fall wide, short or long; some never go off. The worse the salvo went, the more of them miss.
- Horse batteries limber up to move and unlimber to fire: the Austrian gunners swing off their bench, the Swedish ones off their horses.
- Gunboats row with every oar together, ship their oars to glide under a bridge, turn their bow on the target to fire over it, and go down by the head when they are lost. Round shot that falls in the river throws up a column of water.
- Garrochistas and the Polish Krakusi charge with levelled lances, cuirassiers with straight swords; the Ordenança goes in with the pike.
- Regiments that surrender ground their arms, put up their hands and are led off past the captors' side of the field. A captured battery loses its crew, and its guns are left standing on the field.
- A few words over the field tell what a special rule did: *Ambush*, *299 prisoners*, *Guns captured*, *+300 supply*.
- Cavalry riding through a gap in an enemy line draw a volley from the regiments either side, which wheel to fire into the gap as the riders pass.
- Line infantry engaging an adjacent enemy level their bayonets and charge to the drum behind their officer; the defenders brace to meet them, and both sides' losses fall at the clash.
- Grenadiers (the British Foot Guards and the French Old Guard in bearskins, the Prussian Guard in plumed shakos, the Pavlovsky in mitres, and so on) light and throw hand grenades before they charge. The grenades burst among the enemy with flying iron, smoke and scorched turf, and the men go in behind them.
- Men fall when the shot lands and stay on the field. Regiments that are wiped out drop their colours with a "ROUTED" marker.
- Entrenching throws up earthworks, cannon erect palisades, units wade through fords, and reinforcements march out of the command centre.
- Flags, trees and grass move in the wind, and the water flows.
- Sound is synthesised with WebAudio, with a field reverb, and distant fire is muffled by distance. It covers:
  - gritty, crackling musket volleys and ragged skirmish fire
  - cannon, and round shot landing
  - boots marching behind the drum, and the Rifles' bugle-horn
  - galloping squadrons and gun teams rumbling into place
  - rockets hissing off their rack and bursting
  - sabres whistling and clashing in a charge, and a bayonet charge going in with a cheer
  - bugle calls when the capture point or a depot changes hands, a flare-up as each capture-point brazier is lit, and a victory fanfare

**Playing in 3D.** Hovering a tile shows its terrain, MP cost and defence, plus a march path or an "engage" hint. The selected regiment's march range, dangerous gaps in the enemy line, firing arc and attackable targets are painted on the ground. Clicking a distant reachable tile marches there using the same `mv` command the CLI and the AI use. At every turn change the camera swings round behind the army whose turn it is. The **Follow** camera (on by default in AI mode) flies to the action, and a minimap shows where you are looking.

| Input | Action |
| :--- | :--- |
| Click | Select / move / attack (a click on a unit label selects it too) |
| Drag · Right-drag · Wheel | Pan · Rotate · Zoom |
| WASD / arrows · Q / E | Pan · Rotate |
| Double-click / `F` | Focus a tile / the selected regiment |
| `Home` | Overview of the whole field |

**Picture quality.** The **High / Low** button switches shadows, bloom, colour grading and full resolution on or off. On *High*, a machine that cannot keep up gives things up by itself, one step at a time: first sharpness, then the glow, then shadows and detail. Pressing the button starts again from the top.

The 3D code lives in `src/three/`, and three.js is code-split so the 2D view stays light. The folders are:
- `world/`: the landscape, water, sky and scenery.
- `materials/`: the surfaces of cloth, leather, metal, hide, stone, turf and water, painted in code.
- `models/`: procedural soldiers, horses, guns, flags, trees and buildings.
- `units/`: formations, the jointed rig and its poses, and per-figure animation.
- `scene/`: the renderer, camera, effects, bloom and grading, audio and overlays.

# Deploy to Google Cloud (Cloud Run)
Regiments is a static single-page app, so it deploys as a small nginx container on [Cloud Run](https://cloud.google.com/run). Cloud Run scales to zero, so you only pay while someone is playing. The repo includes:
- `Dockerfile`: builds the app with Node 22, then serves `dist/` with unprivileged nginx on Cloud Run's `$PORT`.
- `deploy/nginx.conf.template`: SPA fallback, gzip, long-lived caching for fingerprinted `/assets`, and no caching for `index.html`.
- `cloudbuild.yaml`: build → push to Artifact Registry → deploy to Cloud Run, for continuous deployment.

**API keys stay in the browser.** Players type their Gemini, Claude, OpenAI, OpenRouter and LangSmith keys into *AI Settings*, and the deployed site never sees them. Don't put keys in a `.env` for the build: Vite inlines `define`d variables into the public JavaScript. `.dockerignore` keeps `.env*` files out of the image anyway.

### One-time setup
```bash
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com
```

### Option A: deploy from your machine (one command)
```bash
gcloud run deploy regiments --source . --region us-central1 --allow-unauthenticated
```
Cloud Build builds the `Dockerfile` remotely, so you don't need Docker installed. The command prints the service URL when it finishes. Run it again to ship a new version.

### Option B: deploy automatically on every push to `main`
1. Create the image repository once:
   ```bash
   gcloud artifacts repositories create regiments --repository-format=docker --location=us-central1
   ```
2. Let Cloud Build deploy to Cloud Run. New projects build as the Compute Engine default service account; older projects use `PROJECT_NUMBER@cloudbuild.gserviceaccount.com` instead.
   ```bash
   PROJECT_ID=$(gcloud config get-value project)
   SA="$(gcloud projects describe $PROJECT_ID --format='value(projectNumber)')-compute@developer.gserviceaccount.com"
   for role in roles/run.admin roles/iam.serviceAccountUser roles/artifactregistry.writer; do
     gcloud projects add-iam-policy-binding $PROJECT_ID --member="serviceAccount:$SA" --role=$role
   done
   ```
3. In the console, open **Cloud Build → Triggers → Create trigger**:
   - Connect this GitHub repository.
   - Event: *Push to a branch*, branch `^main$`.
   - Configuration: *Cloud Build configuration file* `cloudbuild.yaml`.

You can also run the pipeline by hand with `gcloud builds submit --config cloudbuild.yaml`. To change the region, service name or repository name, pass `--substitutions=_REGION=europe-west1,_SERVICE=regiments,_REPOSITORY=regiments`.

### Test the container locally
```bash
docker build -t regiments .
docker run --rm -p 8080:8080 regiments   # open http://localhost:8080
```

> If `--allow-unauthenticated` fails with a policy error, your organisation restricts public services (Domain Restricted Sharing). Ask an org admin for an exception, or keep the service private and put it behind IAP.

# Starting Point
<img width="1470" height="677" alt="Screenshot 2026-03-26 at 10 48 48" src="https://github.com/user-attachments/assets/281a4ac0-ea71-4b05-8af7-d1a1dcf43990" />

# Langsmith Trace of AI Interaction
<img width="961" height="525" alt="Screenshot 2026-03-26 at 14 00 12" src="https://github.com/user-attachments/assets/32d2b873-1dbc-4654-926f-f351578a988f" />

# AI General Monologues
Watching the AI monologuing about art of war is quite fascinating, ...and frightening.
<img width="1465" height="674" alt="Screenshot 2026-03-27 at 09 57 07" src="https://github.com/user-attachments/assets/260b5634-7c28-40b8-8f6f-543504731729" />
<img width="1470" height="665" alt="Screenshot 2026-03-27 at 09 58 01" src="https://github.com/user-attachments/assets/5ac6f396-9a1e-459e-bd99-1c41d850f8b0" />


# Setting
![WhatsApp Image 2026-03-26 at 16 32 59](https://github.com/user-attachments/assets/eccab639-81ac-4a99-82ae-65ca923bd6d7)
