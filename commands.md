# Regiments - CLI Reference

This document provides a comprehensive list of commands, their usage, and the rules governing the game.

## General Commands

| Command | Usage | Description |
| :--- | :--- | :--- |
| `help` | `help` | Displays the list of available commands. |
| `ls` | `ls [all\|idle\|types\|map\|supply\|info <id>\|tile <x>:<y>\|costs]` | Lists information about the game state. |
| `whoami` | `whoami` | Shows your player ID and current supply. |
| `status` | `status` | Shows turn number, current player, and Capture Point status. |
| `clear` | `clear` | Clears the command log. |
| `end` | `end` | Ends your current turn. |

### `ls` Sub-commands
- `ls`: Lists all regiments you currently control.
- `ls all`: Lists every regiment on the map (both yours and the enemy's).
- `ls types`: Lists the unit types your army can `spawn`.
- `ls map`: Lists strategic locations (Command Centers, Supply Nodes, Capture Point) and their owners.
- `ls supply`: Shows the current supply levels for both players.
- `ls info <id>`: Shows detailed statistics for a specific unit (e.g., `ls info p1-l1`).
- `ls idle` (or `idle`): Lists your regiments that have not moved, fought, turned, dug in, formed square or been told to hold this turn, with the enemies each can engage now and the nearest enemy.
- `ls tile <x>:<y>`: Shows terrain and unit information for a specific tile (e.g., `ls tile 10:10`).
- `ls costs`: Shows the supply cost to spawn each unit type.

---

## Unit Action Commands

| Command | Usage | Description |
| :--- | :--- | :--- |
| `sel` | `sel <id>` | Selects a unit on the map (visual only). |
| `hold` | `hold <id>` | Keeps a regiment where it is this turn on purpose, so it no longer counts as idle. Free; the regiment can still fight. |
| `mv` | `mv <id> <x>:<y>` | Moves a unit to a tile along the cheapest path (several tiles in one command). Costs the path's MP. The unit ends up facing its last step. |
| `eg` | `eg <id> <targetId>` | Engages (attacks) an enemy unit in range and in its firing arc. Once per unit per turn (Garrochistas: twice); costs 1 MP, so a unit with none left cannot attack. |
| `ent` | `ent <id>` | Toggles entrenchment. Entrenching increases defense and costs all remaining MP (min 1); an entrenched unit cannot move. Leaving the earthworks costs 1 MP. Gunboats cannot dig in. |
| `rtr` | `rtr <id>` | Rotates a unit 90° clockwise. Costs 1 MP. |
| `rtl` | `rtl <id>` | Rotates a unit 90° counter-clockwise. Costs 1 MP. |
| `rlt` | `rlt <id>` | Alias for `rtl`. |
| `rtn` `rte` `rts` `rtw` | `rtn <id>` | Faces a unit north, east, south or west. Costs 1 MP. |
| `box` | `box <id>` | Toggles Box Formation (Line Infantry, Grenadiers, Royal Marines, Landwehr, Grenzer, Finnish Infantry, Lusitanian Legion and Real Africano only, 1 MP). 360° fire; cavalry deal only 25% damage to it (Polish Lancers: full damage) and take full return fire. The square deals half damage to non-cavalry, cannot move, and takes double damage from cannon, rockets and gunboats. |
| `pal` | `pal <id>` | Toggles Palisades (Cannons, Position Batteries, Cavalry Batteries and Wendes Horse Batteries only, all remaining MP). +70% defense, but restricts firing to a 90° cone and the gun cannot move or rotate. |
| `spawn` | `spawn <type> [<x>:<y>]` | Spawns a new unit at an adjacent empty tile near your Command Center. Every army: `line_infantry`, `grenadiers` (at most 3 in the field at once), `light_infantry`, `cannon`, `hussars`, `chasseurs`. Each army has two more types of its own: see *National Regiments* below. Only Don Cossacks and Gunboats can name their tile, more than 3 tiles from every enemy regiment. `spawn cossacks <x>:<y>`: an empty tile on the left or right edge of the map, not a river or hills, outside the enemy's 4 home rows. `spawn gunboats <x>:<y>`: an empty river tile in your own half of the map; without a tile they arrive as far forward on it as they may. New units get ids like `p1-l7`. |

### National Regiments
What each army alone can `spawn`, besides the types above.

| Army | Type | At once | Example ID |
| :--- | :--- | :---: | :--- |
| British | `marines` | 2 | `p1-m1` |
| British | `rockets` | 1 | `p1-r1` |
| French | `lancers` | 2 | `p1-la1` |
| French | `young_guard` | 3 | `p1-yg1` |
| Prussian | `landwehr` | any | `p1-lw1` |
| Prussian | `volunteer_jaeger` | 2 | `p1-vj1` |
| Russian | `cossacks` | 4 | `p1-co1` |
| Russian | `position_battery` | 2 | `p1-pb1` |
| Austrian | `grenzer` | 4 | `p1-gr1` |
| Austrian | `cavalry_battery` | 2 | `p1-cb1` |
| Polish | `krakusi` | 3 | `p1-kr1` |
| Polish | `cuirassiers` | 1 | `p1-cu1` |
| Spanish | `garrochistas` | 2 | `p1-ga1` |
| Spanish | `guerrilleros` | 3 | `p1-gu1` |
| Bavarian | `dragoons` | 2 | `p1-dr1` |
| Bavarian | `mountain_riflemen` | 2 | `p1-mr1` |
| Saxon | `garde_du_corps` | 1 | `p1-gc1` |
| Saxon | `zastrow_cuirassiers` | 1 | `p1-zc1` |
| Swedish | `finnish_infantry` | 3 | `p1-fi1` |
| Swedish | `horse_battery` | 2 | `p1-hb1` |
| Portuguese | `lusitanian_legion` | 3 | `p1-ll1` |
| Portuguese | `ordenanca` | any | `p1-or1` |
| Danish | `gunboats` | 2 | `p1-gb1` |
| Danish | `ski_battalion` | 2 | `p1-sk1` |
| Neapolitan | `real_africano` | 2 | `p1-ra1` |
| Neapolitan | `guards_of_honour` | 2 | `p1-gh1` |

---

## Simple Rules

1.  **Turns**: Players take turns moving and attacking. Each turn, units regain their Maximum Movement Points (MP).
2.  **Movement**: `mv` finds the cheapest path in north, south, east and west steps (no diagonal steps), and cannot pass through any occupied tile. Entering a tile costs:
    -   **Road**: 0.5 MP.
    -   **Grass, Forest, Village and the objectives**: 1 MP.
    -   **Mountain (Hill)**: 2 MP (Ski Battalion: 1 MP).
    -   **River**: 3 MP (Royal Marines: 1 MP, and no defense penalty; Ski Battalion: 1 MP).
    -   Gunboats move only on river tiles, 1 MP each and diagonally too. Passing under a bridge costs 2 MP; they cannot stop there.
3.  **Combat**:
    -   Units have a **Firing Line** (facing). Line Infantry can only shoot forward.
    -   **Flanking**: Attacking a unit from its side or rear (anywhere outside the 90° cone ahead of its facing) deals 50% more damage.
    -   **Bayonet Charge**: Line Infantry (not in a square) that engages an adjacent enemy charges instead of firing. Entrenchment and palisades protect neither side, the charge deals +20%, and the defender always fights back at −10% (half that if charged in the flank or rear).
    -   **Grenades**: Grenadiers fight as Line Infantry, but when they charge they throw hand grenades first: double damage instead of +20%, no cover protects the target, and only its survivors fight back.
    -   **Cavalry**: Devastating against Light Infantry in the open and Line Infantry flanks.
    -   **National regiments**: Each fights as one of the types above, with a rule of its own.
        -   *British*: Royal Marines fight as Line Infantry and move freely in rivers. The Rocket Troop's salvoes do anything from nothing to 2.5 times their normal damage.
        -   *French*: Polish Lancers charge like Hussars, and squares do not stop them. The Young Guard fires and charges in any direction.
        -   *Prussian*: Landwehr fire poorly but fight hand to hand like Line Infantry. Volunteer Jäger fight as Light Infantry, and Line Infantry and Landwehr next to them deal 15% more damage.
        -   *Russian*: Don Cossacks charge like lighter Hussars and can arrive on a flank. A Position Battery deals double damage at 1 or 2 tiles.
        -   *Austrian*: earthworks protect entrenched Grenzer from the bayonet too. An enemy on the next tile does a Cavalry Battery only half damage.
        -   *Polish*: Krakusi deal 60% more damage to cavalry. Artillery does the 14th Cuirassiers only half damage.
        -   *Spanish*: Garrochistas attack twice a turn, but take full return fire. Enemy supply nodes and Command Centers within 4 tiles of Guerrilleros pay their supply to you.
        -   *Bavarian*: Bavarian Dragoons deal 50% more damage to guns and rockets, and capture a battery they destroy for 300 supply. Mountain Riflemen shoot 4 tiles from a hill.
        -   *Saxon*: earthworks give no protection from the Garde du Corps. Infantry that a charge of the Zastrow Cuirassiers leaves with less than a third of its strength surrenders.
        -   *Swedish*: losses do not weaken the blows of Finnish Infantry until half its men are gone. A Wendes Horse Battery does double damage to guns, rockets and gunboats.
        -   *Portuguese*: the Lusitanian Legion closes a gap of two tiles with another line regiment. Nobody hits back when the Ordenança attacks from a forest or a hill.
        -   *Danish*: cavalry cannot charge Gunboats, and infantry can only fire at them. The Ski Battalion crosses hills and rivers for 1 MP a tile.
        -   *Neapolitan*: hills, villages, supply nodes and the Command Center give no cover from the Real Africano. The Guards of Honour, and every regiment beside them, cannot be flanked.
    -   **Cannons**: Long range, but weak at close range (adjacent). Deal double damage to units in Box Formation.
    -   **Squares**: Cavalry (except Polish Lancers) deal only 25% damage to Line Infantry in Box Formation and take full return fire; the square's own fire is halved against everything except cavalry.
4.  **Supply**:
    -   Earn +50 Supply per turn base.
    -   Earn +25 Supply per turn for each **Supply Node** held.
    -   Spawning units costs Supply.
5.  **Winning**:
    -   **Capture Point**: Capture the center point and keep it for 5 of your turns. It stays yours until an enemy unit steps onto it.
    -   **Command Center**: Move any unit onto the enemy's Command Center.
    -   **Annihilation**: Destroy every enemy regiment.

---

## Initial Unit Deployment

The *Combined arms* army, which both sides field unless you choose another.

### Player 1 (Bottom)
| ID | Unit Type | Position (X:Y) |
| :--- | :--- | :--- |
| `p1-cc` | Command Center | 10:19 |
| `p1-l1` | Line Infantry | 5:17 |
| `p1-l2` | Line Infantry | 7:17 |
| `p1-l3` | Line Infantry | 9:17 |
| `p1-l4` | Line Infantry | 11:17 |
| `p1-l5` | Line Infantry | 13:17 |
| `p1-l6` | Line Infantry | 15:17 |
| `p1-li1` | Light Infantry | 4:16 |
| `p1-li2` | Light Infantry | 16:16 |
| `p1-c1` | Cannon | 8:18 |
| `p1-c2` | Cannon | 12:18 |
| `p1-h1` | Hussars | 2:17 |
| `p1-h2` | Hussars | 18:17 |
| `p1-ch1` | Chasseurs | 10:18 |

### Player 2 (Top)
| ID | Unit Type | Position (X:Y) |
| :--- | :--- | :--- |
| `p2-cc` | Command Center | 10:0 |
| `p2-l1` | Line Infantry | 5:2 |
| `p2-l2` | Line Infantry | 7:2 |
| `p2-l3` | Line Infantry | 9:2 |
| `p2-l4` | Line Infantry | 11:2 |
| `p2-l5` | Line Infantry | 13:2 |
| `p2-l6` | Line Infantry | 15:2 |
| `p2-li1` | Light Infantry | 4:3 |
| `p2-li2` | Light Infantry | 16:3 |
| `p2-c1` | Cannon | 8:1 |
| `p2-c2` | Cannon | 12:1 |
| `p2-h1` | Hussars | 2:2 |
| `p2-h2` | Hussars | 18:2 |
| `p2-ch1` | Chasseurs | 10:1 |
