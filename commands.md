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
| `eg` | `eg <id> <targetId>` | Engages (attacks) an enemy unit in range and in its firing arc. Once per unit per turn; costs 1 MP, so a unit with none left cannot attack. |
| `ent` | `ent <id>` | Toggles entrenchment. Entrenching increases defense and costs all remaining MP (min 1); an entrenched unit cannot move. Leaving the earthworks costs 1 MP. |
| `rtr` | `rtr <id>` | Rotates a unit 90° clockwise. Costs 1 MP. |
| `rtl` | `rtl <id>` | Rotates a unit 90° counter-clockwise. Costs 1 MP. |
| `rlt` | `rlt <id>` | Alias for `rtl`. |
| `rtn` `rte` `rts` `rtw` | `rtn <id>` | Faces a unit north, east, south or west. Costs 1 MP. |
| `box` | `box <id>` | Toggles Box Formation (Line Infantry, Grenadiers, Royal Marines and Landwehr only, 1 MP). 360° fire; cavalry deal only 25% damage to it (Polish Lancers: full damage) and take full return fire. The square deals half damage to non-cavalry, cannot move, and takes double damage from cannon and rockets. |
| `pal` | `pal <id>` | Toggles Palisades (Cannons and Position Batteries only, all remaining MP). +70% defense, but restricts firing to a 90° cone and the gun cannot move or rotate. |
| `spawn` | `spawn <type> [<x>:<y>]` | Spawns a new unit at an adjacent empty tile near your Command Center. Types: `line_infantry`, `grenadiers` (at most 3 in the field at once), `light_infantry`, `cannon`, `hussars`, `chasseurs`; British only: `marines` (at most 2), `rockets` (at most 1); French only: `lancers` (at most 2), `young_guard` (at most 3); Prussian only: `landwehr`, `volunteer_jaeger` (at most 2); Russian only: `cossacks` (at most 4), `position_battery` (at most 2). Only Don Cossacks can name their tile, with `spawn cossacks <x>:<y>`: an empty tile on the left or right edge of the map, not a river or hills, more than 3 tiles from every enemy regiment and outside the enemy's 4 home rows. New units get ids like `p1-l7`. |

---

## Simple Rules

1.  **Turns**: Players take turns moving and attacking. Each turn, units regain their Maximum Movement Points (MP).
2.  **Movement**: `mv` finds the cheapest path in north, south, east and west steps (no diagonal steps), and cannot pass through any occupied tile. Entering a tile costs:
    -   **Road**: 0.5 MP.
    -   **Grass, Forest, Village and the objectives**: 1 MP.
    -   **Mountain (Hill)**: 2 MP.
    -   **River**: 3 MP (Royal Marines: 1 MP, and no defense penalty).
3.  **Combat**:
    -   Units have a **Firing Line** (facing). Line Infantry can only shoot forward.
    -   **Flanking**: Attacking a unit from its side or rear (anywhere outside the 90° cone ahead of its facing) deals 50% more damage.
    -   **Bayonet Charge**: Line Infantry (not in a square) that engages an adjacent enemy charges instead of firing. Entrenchment and palisades protect neither side, the charge deals +20%, and the defender always fights back at −10% (half that if charged in the flank or rear).
    -   **Grenades**: Grenadiers fight as Line Infantry, but when they charge they throw hand grenades first: double damage instead of +20%, no cover protects the target, and only its survivors fight back.
    -   **Cavalry**: Devastating against Light Infantry in the open and Line Infantry flanks.
    -   **National regiments**: Royal Marines fight as Line Infantry and move freely in rivers. The Rocket Troop's salvoes do anything from nothing to 2.5 times their normal damage. Polish Lancers charge like Hussars, and squares do not stop them. The Young Guard fires and charges in any direction. Landwehr fire poorly but fight hand to hand like Line Infantry. Volunteer Jäger fight as Light Infantry, and Line Infantry and Landwehr next to them deal 15% more damage. Don Cossacks charge like lighter Hussars and can arrive on a flank. A Position Battery deals double damage at 1 or 2 tiles.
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
