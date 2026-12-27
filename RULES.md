# ⚔️ Regiments

Welcome to **Regiments**, a turn-based strategy game of maneuver, supply, and attrition.

Before the battle, each player chooses one of thirteen armies: **British**, **French**, **Prussian**, **Russian**, **Austrian**, **Polish**, **Spanish**, **Bavarian**, **Saxon**, **Swedish**, **Portuguese**, **Danish** or **Neapolitan**. The two must differ. The choice sets regiment names, uniforms, flags and team colours. The rules are the same for both sides, except that the first four armies each have two kinds of regiment no other army can raise.

---

## 🚩 Objectives
To achieve total victory, you must accomplish **one** of the following:
1.  **Decapitation Strike**: Capture the enemy **Command Center (CC)** by moving any unit onto it.
2.  **Strategic Dominance**: Capture the central **Capture Point** (10:10) by moving any unit onto it, then keep it for **5 of your turns**. It stays yours after your unit moves off, until an enemy unit steps onto it. Each of your turns that ends while you own it counts, including the turn you take it.
    *   *Note: If the enemy captures the point, your progress is reset to 0.*
3.  **Annihilation**: Destroy every enemy regiment.

---

## 📦 Supply & Reinforcements
Supply is the lifeblood of your army. It is used to call in reinforcements.
*   **Base Supply**: +50 per turn (if you control your Command Center).
*   **Supply Nodes**: +25 per turn for each node captured.
*   **Reinforcements**: Spend supply to spawn new units in empty tiles adjacent to your Command Center.
    *   *Note: Reinforcements cannot move or attack on the turn they arrive.*

---

## 💂 Regiment Types
Each unit has unique strengths and tactical roles:

| Unit Type | Role | Men | MP | Range | Special Traits |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Line Infantry** | Main Battle Force | 1000 | 3 | 2 | Fires only ahead, in a lane 3 tiles wide. Charges with the **bayonet** at close quarters. Can form **Box Formation**. |
| **Grenadiers** | Elite Assault Infantry | 800 | 3 | 2 | Fight as Line Infantry, but hit harder and are harder to hurt. Throw **hand grenades** as they charge. At most 3 per army in the field at once. |
| **Light Infantry** | Skirmishers | 600 | 4 | 3 | 360° firing arc. Line Infantry cannot return their fire. |
| **Cannon** | Artillery | 150 | 2 | 8 | Very long range, but only 30% damage at distance 1. Can build **Palisades**. |
| **Hussars** | Light Cavalry | 400 | 6 | 1 | Sabre charges. ×2.5 damage vs Light Infantry; take only 40% of return fire. |
| **Chasseurs** | Mounted Skirmishers | 400 | 6 | 3 | Carbines with a 360° firing arc. Line Infantry cannot return their fire. |

Grenadiers follow every rule below that names Line Infantry: the firing lane, the bayonet, squares, the Zone of Control, and what hussars and skirmishers do to them.

### National regiments
The British, French, Prussian and Russian armies each have two kinds of regiment of their own.

| Unit Type | Army | Men | MP | Range | Special Traits |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Royal Marines** | British | 900 | 3 | 2 | Fight as Line Infantry in every rule, and are at home in a **river**: 1 MP to enter instead of 3, and no −20% defense there. At most 2 in the field at once. |
| **Rocket Troop** | British | 150 | 4 | 5 | 360° firing arc. **Wildly unreliable**: each salvo does anything from nothing to 2.5 times its normal damage. Otherwise as Cannon: 30% damage at distance 1, half against entrenched units, double against squares. No palisades. At most 1 in the field at once. |
| **Polish Lancers** | French | 400 | 6 | 1 | Charge like Hussars, and **squares give no protection against them**. No bonus vs Light Infantry. At most 2 in the field at once. |
| **Young Guard** | French | 700 | 4 | 2 | 360° firing arc, and **charges with the bayonet in any direction**. Cannot form Box Formation and has no Zone of Control. At most 3 in the field at once. |
| **Landwehr** | Prussian | 850 | 3 | 2 | Fight as Line Infantry in every rule. Their fire is weak, but **hand to hand they hit as hard as Line Infantry**, man for man. No limit on their number. |
| **Volunteer Jäger** | Prussian | 500 | 4 | 3 | Fight as Light Infantry in every rule. **Line Infantry and Landwehr on the 8 tiles around them deal 15% more damage**, attacking or fighting back. At most 2 in the field at once. |
| **Don Cossacks** | Russian | 400 | 7 | 1 | Charge like Hussars, but strike more lightly. No bonus vs Light Infantry. As reinforcements they can **arrive on the left or right edge of the map** (see below). At most 4 in the field at once. |
| **Position Battery** | Russian | 240 | 1 | 8 | Fires as Cannon, but **canister deals double damage at 1 or 2 tiles**, with no reduction at distance 1. Can build Palisades. At most 2 in the field at once. |

*   **Where Don Cossacks can arrive**: beside your Command Center like any other reinforcement, or on an empty tile of the map's left or right edge that is not a river or hills, is more than 3 tiles from every enemy regiment, and lies outside the enemy's 4 home rows.

| Unit Type | Supply cost |
| :--- | :---: |
| Line Infantry | 300 |
| Light Infantry | 360 |
| Hussars | 450 |
| Chasseurs | 540 |
| Cannon | 600 |
| Grenadiers | 750 |
| Royal Marines (British) | 360 |
| Rocket Troop (British) | 540 |
| Polish Lancers (French) | 600 |
| Young Guard (French) | 480 |
| Landwehr (Prussian) | 240 |
| Volunteer Jäger (Prussian) | 390 |
| Don Cossacks (Russian) | 330 |
| Position Battery (Russian) | 750 |

---

## 🗺️ Terrain & Movement
Movement Points (MP) are consumed based on the terrain type:

| Terrain | MP Cost | Defense Bonus | Notes |
| :--- | :--- | :--- | :--- |
| **Grass** | 1 | 0% | Standard terrain. |
| **Road** | 0.5 | 0% | Rapid movement, including bridges. |
| **Forest** | 1 | +50% | Heavy cover. |
| **Buildings** (village) | 1 | +40% | Infantry only; other units get no bonus. |
| **Mountain** (hills) | 2 | +30% | Slow going. |
| **River** | 3 | -20% | Dangerous crossing; units are vulnerable. Royal Marines pay 1 MP and keep their full defense. |
| **Supply Node** | 1 | +30% | |
| **Capture Point** | 1 | -30% | Exposed: hold the ground around it rather than the tile. |
| **Command Center** | 1 | +60% | |

---

## ⚙️ Combat Mechanics
*   **Firing Lines**: Line Infantry can only shoot ahead of their facing (North, South, East, or West), in a lane 3 tiles wide.
*   **Facing**: A unit that moves ends up facing the direction of its last step.
*   **Rotation**: You can rotate a unit's facing for **1 MP**. This is crucial for repositioning your firing line.
*   **Range**: Distance is the larger of the horizontal and vertical gaps, so diagonals count as 1. Ranges are in the table above.
*   **Damage**: Damage is calculated based on the number of men, attack stats, and the target's effective defense (terrain + entrenchment + palisades, at most 95%).
*   **Flanking**: A unit's front is the 90° cone ahead of its facing. Attacks from anywhere else, the side or the rear, deal +50% damage (Hussars, Lancers and Cossacks hitting Line Infantry in the flank deal double). Return fire follows the same rule, so face your target.
*   **Bayonet Charge**: Line Infantry (not in a square) that attacks an adjacent enemy charges with the bayonet instead of firing a volley. The Young Guard does the same, and need not face its target.
    *   **No cover in a melee**: entrenchment and palisades protect neither side. Terrain still counts.
    *   **Shock**: the charge deals +20% damage, and flanking still applies on top.
    *   **The defender always fights back**, whatever its facing, at −10%; a regiment charged in the flank or rear (outside its front cone) fights back at half that.
*   **Grenades**: Grenadiers that charge throw hand grenades into the enemy first.
    *   **Devastating**: the charge deals double damage instead of +20%, and flanking still applies on top.
    *   **No cover at all**: earthworks, woods, hills and village walls give the target no protection.
    *   **Only survivors fight back**: the grenades burst before the lines meet, so the reply comes from the men still standing.
    *   **Close quarters only**: grenadiers do not throw at range 2, from inside a square, or when they are the ones being attacked.
*   **Zone of Control**: An empty tile between two enemy Line Infantry (left and right, or above and below) cannot be entered by infantry or cannon. Cavalry can pass but lose 15% of their men.

---

## 🛡️ Special Abilities
*   **Entrench (all remaining MP, at least 1)**: Grants a +60% defense bonus, and cannon and rockets deal half damage to the unit. Not allowed on the Capture Point.
    *   **Holds the regiment in place**: an entrenched regiment cannot move. Leaving the earthworks (`ent` again) costs 1 MP, and the regiment can then march with the MP it has left.
*   **Box Formation (1 MP to form or disband)**: (Line Infantry, Grenadiers, Royal Marines and Landwehr only)
    *   Grants a 360° firing arc, and the square cannot be flanked.
    *   **Proof against cavalry**: Hussars, Chasseurs and Cossacks deal only **25% damage** to a square. Polish Lancers, whose lances outreach the bayonets, deal full damage.
    *   **Deadly to cavalry**: a square returns full fire on any cavalry that attacks it. Charging Hussars, Lancers and Cossacks lose their usual 60% protection from return fire, and Chasseurs no longer escape return fire as skirmishers.
    *   **Reduced firepower**: only one face can fire at anything else, so a square deals **half damage** to infantry and artillery (attacking or returning fire). It still shoots at cavalry with full strength.
    *   **Immobile**: a square cannot move; disband it first.
    *   **Vulnerable to artillery**: Cannon and rocket fire deals **double damage** to a unit in Box Formation.
*   **Palisades (all remaining MP, at least 1, to build or remove)**: (Cannons and Position Batteries only)
    *   Grants a +70% defense bonus.
    *   Restricts firing to a 90° frontal cone, and the gun cannot move or rotate.

---

## 💡 Tactical Tips
*   **Protect the Flanks**: Line Infantry are vulnerable if the enemy moves outside their narrow firing line.
*   **Combined Arms**: Use Hussars to hunt down Light Infantry, and Cannons to soften up entrenched positions.
*   **Storm the Earthworks**: Volleys barely scratch an entrenched line, but a bayonet charge ignores its earthworks. March Line Infantry up to it and charge.
*   **Send in the Grenadiers**: Nothing clears a dug-in line or a village faster, but they have to get there. Screen them from guns, skirmishers and hussars on the way in, and charge from the flank if you can.
*   **Squares Invite Shot**: A Box Formation that stops cavalry is a gift to enemy guns. Pin the enemy with Hussars, then let the Cannons fire into the square.
*   **Up the River**: A river is a wall to everyone but the Royal Marines. Send them along it to come out on the enemy's flank.
*   **Break the Square**: Polish Lancers can ride at a square, but it still gives them its full fire. Let the guns shake it first.
*   **Numbers Tell**: Landwehr are poor shots. March them up to the enemy, put Volunteer Jäger beside them, and settle it hand to hand.
*   **Ride Round**: Keep supply in hand for Don Cossacks. Call them up on the flank the enemy has left open, behind his guns.
*   **Plant the Heavy Guns**: A Position Battery moves one tile a turn. Put it where the enemy must come, and let him come within 2 tiles.
*   **Supply is Key**: Don't ignore the Supply Nodes in the center; they provide the extra resources needed for a prolonged war.
*   **The Center Holds**: The Capture Point is the fastest way to win if you can establish a strong defensive perimeter around it.
