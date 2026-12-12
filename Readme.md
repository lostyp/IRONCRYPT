# IRONCRYPT

**IRONCRYPT** is a retro pixel-art 2D roguelite dungeon shooter featuring procedurally generated multi-room floors, multi-phase boss encounters, unlockable weapons, and permanent character progression.

Fight through nine escalating floors across three distinct dungeon biomes alongside your feline companion, dodge bullet-hell patterns, loot chests and merchants, and invest Soul Gems in the Sanctuary Hub to grow stronger after every run.

> **Play Live Demo:** Try **IRONCRYPT** directly in your browser at **[https://ironcrypt.ai.studio/](https://ironcrypt.ai.studio/)**

---

## Screenshots

### Dungeon Combat — Stone Catacombs
![IRONCRYPT Dungeon Combat](src/assets/images/scene_dungeon_combat.png)
*Fast-paced top-down action in procedurally generated rooms with destructible crates, explosive barrels, critical strikes, and a live pixel minimap.*

### Boss Encounter — Cryo Archlich
![IRONCRYPT Boss Fight](src/assets/images/scene_boss_cryo_archlich.png)
*Dash through spiraling projectile rings and telegraphed frost hazards in multi-phase boss arenas.*

### Sanctuary Hub — Upgrades & Armory
![IRONCRYPT Sanctuary Hub](src/assets/images/scene_sanctuary_hub.png)
*Prepare between runs at the Upgrade Anvil and Weapon Armory before stepping through the northern crypt gate.*

---

## Core Features

- **Procedurally Generated Dungeons**: Explore interconnected room graphs across **9 floors (1-1 through 3-3)** containing combat waves, treasure chests, coin merchants, and exit portals.
- **3 Distinct Biomes & Multi-Phase Bosses**:
  - **Stone Catacombs (1-1 to 1-3)** — *The Iron Warden*: Radial cannon rings, seismic bull-charges, and enraged grunt summons.
  - **Frost Crypt (2-1 to 2-3)** — *Cryo Archlich*: Rotating ice-needle spirals, arena teleports, and telegraphed Frost Novas.
  - **Obsidian Citadel (3-1 to 3-3)** — *Crimson Overlord*: Hellfire meteor strikes, chrysanthemum bullet-hell bursts, and shadow charges.
- **10 Unlockable Weapons**: Unlock and equip firearms, melee cleavers, piercing bows, railguns, rocket launchers, and homing staves using Soul Gems or by defeating signature bosses:
  - *Iron Sidearm*, *Butcher's Knife* (deflects enemy bullets), *Crypt Scattergun*, *Brass Pulse SMG*, *Venom Crossbow*, *Frost Lance*, *Twin Plasma Pistols*, *Arc Railgun*, *Hellfire Launcher*, and *Sunbreaker Staff*.
- **Permanent Character Progression**: Earn **Soul Gems** on every run and invest them at the Sanctuary's **Upgrade Anvil** across 6 persistent upgrade tracks (5 ranks each):
  - **Vitality Plating** (+Max HP)
  - **Aegis Shield** (+Max Shield & faster recharge)
  - **Arcane Capacitor** (+Max Energy & shard recovery)
  - **Shadow Greaves** (+Move Speed & shorter Dash cooldown)
  - **Runed Trigger** (+Weapon Damage & Crit Chance)
  - **Soul Magnet** (+Gold Coin & Soul Gem drops)
- **Authentic Retro Presentation**: Crisp nearest-neighbor pixel-art sprites, dynamic torchlight flicker, hitstop & screen shake, and synthesized retro Web Audio sound effects with a mute toggle.

---

## Controls

| Action | Input |
| --- | --- |
| Move | `W` `A` `S` `D` or Arrow Keys |
| Aim & Fire / Slash | Mouse Move & Left Click |
| Dodge Dash (with invulnerability frames) | `Space` or `Shift` |
| Swap Weapon | `Q`, `1` / `2`, or Mouse Wheel |
| Interact (Chests, Shops, Stations, Portals) | `E` |
| Pause / Resume | `Esc` |

---

## Game Development Flow

IRONCRYPT was designed and built in six structured stages, separating the 60fps canvas simulation from React UI overlays so gameplay remains smooth and responsive.

```text
Title Screen ──► Sanctuary Hub (Upgrade Anvil · Weapon Armory · Crypt Gate)
      │                                     ▲
      ▼                                     │ Earn Soul Gems & Boss Unlocks
 Dungeon Run (Floors 1-1 → 3-3) ────────────┴──► Run Summary (Victory / Defeat)
      │
      ├─► Procedural Room Graph (Start · Combat · Treasure · Merchant · Boss / Portal)
      ├─► 3 Biomes (Stone Catacombs · Frost Crypt · Obsidian Citadel)
      └─► 3 Multi-Phase Bosses (Iron Warden · Cryo Archlich · Crimson Overlord)
```

### 1. Core Data & Progression Design (`src/game/types.ts`, `src/game/data.ts`)
- Defined strongly typed interfaces for weapons, upgrades, biomes, rooms, props, enemies, projectiles, hazard zones, pickups, and throttled HUD snapshots.
- Authored the 10-weapon catalog across 4 rarity tiers (`common`, `rare`, `epic`, `legendary`), 6 permanent upgrade tracks (5 ranks each), 3 biome color palettes, and 9 stage configurations (`1-1` through `3-3`).
- Implemented `localStorage` persistence (`loadMetaProgress` / `saveMetaProgress`) so Soul Gems, unlocked weapons, equipped starter weapon, best floor, and defeated bosses carry across sessions.

### 2. Procedural Pixel Sprite Bakery & Retro Audio (`src/game/sprites.ts`, `src/game/audio.ts`)
- Built an offscreen canvas sprite compiler that bakes hand-authored pixel matrices with dark outlines into cached, crisp nearest-neighbor sprites for the Knight, feline companion, 8 standard enemy types, 3 multi-phase bosses, 10 weapons, destructible crates/barrels, chests, stations, and pickups.
- Built a zero-asset procedural Web Audio synthesizer using oscillators and bandpass-filtered noise bursts for weapon fire signatures, critical hits, bullet deflections, explosions, crate breaks, dashes, room locks/clears, pickups, and boss intros.

### 3. Procedural Dungeon & Sanctuary Hub Generator (`src/game/dungeon.ts`)
- Built a grid-based connected room-graph generator that grows non-overlapping room layouts per floor, assigns Start, Combat, Treasure, Merchant, and farthest Boss/Portal rooms, carves 3-tile corridors with lockable doorways, surrounds floors with beveled walls, and populates tactical cover patterns (crates, stone pillars, explosive red barrels, and poison green barrels).
- Built the playable Sanctuary Hub with warm plank flooring, flickering torches, an Upgrade Anvil, a Weapon Armory rack, and a walk-in northern dungeon portal.

### 4. 60fps Game Engine & Combat Feel (`src/game/engine.ts`)
- Isolated the `requestAnimationFrame` simulation loop inside a dedicated `GameEngine` class with clamped delta time (`<= 0.05s`), separated continuous held movement from edge-triggered actions (dash, swap, interact), and cleared held inputs on window blur.
- Implemented combat juice: hit flashes, brief simulation hitstop on crits/explosions/boss enrages, decaying camera shake, dash afterimages, floating damage numbers, melee bullet deflection, hitscan lasers, homing orbs, and status effects (slow, poison).
- Scripted distinct enemy AI with visible windup telegraphs (sniper laser sights, `!` alerts, ground impact rings) and 3 unique bosses with phase-2 Enrage triggers at 50% HP.

### 5. Full-Viewport Game Shell & Retro Pixel UI (`src/components/*`, `src/App.tsx`)
- Mounted the pixel canvas inside an isolated container with throttled (~15Hz) HUD snapshots flowing to React so UI updates never stall the game loop.
- Built the Title Screen with a bespoke inline SVG `IRONCRYPT` crest over a live torchlit sanctuary backdrop, a low-occlusion HUD (bronze-framed HP/Shield/Energy bars, pixel minimap, boss bar, contextual ground weapon stats, and weapon slots), and modals for the Upgrade Anvil, Weapon Armory, Pause menu, and Run Summary.

### 6. Build Verification & Visual Polish
- Enforced crisp `image-rendering: pixelated` scaling, retro pixel typography (`Press Start 2P` + `Silkscreen`), WCAG-legible contrast, and keyboard/mouse ergonomics.
- Verified clean TypeScript type-checking (`tsc --noEmit`) and production Vite bundling (`npm run build`).

---

## Detailed Prompt

Use the prompt below as a complete blueprint to recreate or extend **IRONCRYPT**:

```text
Build a 2D retro pixel-art roguelite top-down dungeon shooter web game titled IRONCRYPT using React, TypeScript, Tailwind CSS, and HTML5 Canvas.

1. Visual Style & Presentation
- Follow a distinct 16-bit retro pixel-art aesthetic throughout (crisp nearest-neighbor pixels, dark outlines, pixel-beveled UI frames, Press Start 2P & Silkscreen typography).
- Render all characters, companion pet, enemies, bosses, weapons, crates, barrels, chests, and pickups using an offscreen procedural pixel-matrix sprite bakery—no blurry shapes or external unverified image URLs.
- Add dynamic torchlight flicker, pixel particle bursts, floating damage numbers, dash afterimages, hit flashes, brief hitstop on crits/heavy impacts, decaying screen shake, and a custom pixel crosshair.
- Synthesize retro arcade sound effects with the Web Audio API (distinct per weapon type, hits, crits, explosions, bullet deflection, pickups, door locks, room clears, boss intros) with a mute toggle.

2. Game Shell & Screens
- Full-viewport Game Shell (no website navbar/footer): Title Screen -> Sanctuary Hub / Active Dungeon Run -> Pause / Victory / Game Over modals.
- Title Screen: Live camera drift over the torchlit Sanctuary Hub with an inline SVG pixel-art IRONCRYPT crest, Start Run & Sanctuary Hub buttons, best floor/Soul Gems/unlocked weapons summary, and a single-line control hint.
- Low-occlusion retro HUD: Top-left bronze-framed HP, regenerating Shield, and Energy bars with tabular readouts; top-center Boss Health Bar (or floor announcement banner); top-right Soul Gems, Gold Coins, mute/pause buttons, and a live pixel room minimap with floor label; bottom-left Dash cooldown bar; bottom-center contextual interact prompt and ground-weapon stat bar (DMG, EN, CRT, SPR); bottom-right Primary/Secondary equipped weapon slots.

3. Playable Sanctuary Hub & Permanent Meta-Progression
- Persist Soul Gems, permanent upgrades, unlocked weapons, equipped starter weapon, best floor, and defeated bosses in localStorage.
- Include a playable Sanctuary Hub room with:
  - Upgrade Anvil modal: 6 permanent upgrades (5 ranks each) — Vitality Plating (+HP), Aegis Shield (+Shield & faster regen), Arcane Capacitor (+Energy), Shadow Greaves (+Speed & shorter Dash CD), Runed Trigger (+Damage & Crit), and Soul Magnet (+Coin & Soul Gem drops).
  - Weapon Armory modal: Inspect, unlock (with Soul Gems or Boss kills), and equip any of the 10 weapons as your starting firearm.
  - Northern runic dungeon gate that launches a fresh run when walked into or interacted with.

4. Procedural Level Generation & Biomes
- Generate 9 floors (1-1 through 3-3) across 3 themed biomes:
  - Floors 1-1 to 1-3: Stone Catacombs (gray dungeon stone, warm amber torches).
  - Floors 2-1 to 2-3: Frost Crypt (slate-blue stone, icy cyan torches).
  - Floors 3-1 to 3-3: Obsidian Citadel (dark crimson stone, ember torches).
- Build each floor as a connected room graph with Start, Combat (1–2 enemy waves with locking iron doors), Treasure (weapon chest), Merchant (coin shop for HP, Energy, and a weapon), and farthest Portal or Boss room.
- Populate combat rooms with tactical cover: destructible crates, indestructible stone pillars, explosive red barrels, and poison-pool green barrels.

5. Weapons, Combat & Companion
- Controls: WASD/Arrows move, Mouse aim & fire, Space/Shift dodge dash with invulnerability frames, Q / 1-2 / scroll swap weapons, E interact, Esc pause.
- Implement 10 unique weapons across 4 rarities: Iron Sidearm, Butcher's Knife (melee slash that destroys enemy bullets), Crypt Scattergun, Brass Pulse SMG, Venom Crossbow (piercing + poison DoT), Frost Lance (piercing + chill slow), Twin Plasma Pistols, Arc Railgun (piercing hitscan beam), Hellfire Launcher (explosive AoE rockets), and Sunbreaker Staff (3 homing solar orbs).
- Include an autonomous black pixel cat companion that follows the knight and strikes nearby enemies.

6. Enemies & 3 Unique Multi-Phase Bosses
- Standard enemies with telegraphed attacks: Goblin Grunt, Goblin Marksman (laser sight lock-on), Bone Knight (charge lunge), Flame Imp (3-way fireball), Frost Mage (radial ice ring), Cursed Turret (rotating 4-way barrage), Slime Bomber (explosive detonation), and Citadel Heavy (5-shot heavy fan).
- Three signature bosses on floors 1-3, 2-3, and 3-3, each entering an Enraged Phase 2 at 50% HP and permanently unlocking a signature weapon upon defeat:
  - The Iron Warden (Floor 1-3): Radial cannon rings, seismic bull-charge with shockwave, aimed heavy spread + enraged summons. Unlocks Frost Lance.
  - Cryo Archlich (Floor 2-3): Rotating ice-needle spirals, arena teleports with telegraphed Frost Nova, aimed frost fans. Unlocks Arc Railgun.
  - Crimson Overlord (Floor 3-3): Telegraphed hellfire meteors, chrysanthemum bullet-hell bursts, flame fans + shadow charges. Unlocks Sunbreaker Staff.
```

---

## Getting Started

```bash
# Install dependencies
npm install

# Start the development server
npm run dev

# Build for production
npm run build
```
