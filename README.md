# STARFORGE RELIQUARY — Roguelike Deckbuilder

![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)
![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/ayangg88/roguelike-deckbuilder-20261213-v3/reward.svg)

The Archon is forging a dying star into a crown. You are the last Reliquary
Keeper: climb the **12 floors** of a clockwork observatory, draft a deck,
gather relics, and unmake him before the crown is finished. A complete,
original roguelike deckbuilder in plain static files — deep indigo, amber and
ivory, every figure and card illustration drawn as inline SVG code, WebAudio
forge sounds, zero network requests, zero external assets.

## How to play

Open `game/index.html` in desktop Chrome (or `node serve.ts`, then
http://localhost:8080). Pick a glowing room on the branching map, fight with a
hand of 5 cards and 3 Energy, draft 1 of 3 cards after every victory, and
reach the crown of the Starforge.

- **Mouse:** click a card to play it; click an enemy to aim targeted cards.
- **Keyboard:** `1`–`9` play cards, `←`/`→` aim, `E`/`Space` end turn,
  `S` skip a draft, `D` deck viewer, `Esc` close, `Enter` confirm.
- Deterministic scenes for screenshots: `?shot=combat|map|reward|boss&seed=7`.
  Every run shows its seed; New Run reshuffles the observatory.

## What's inside

- **40 cards** — Attack / Skill / Power / Status across starter, common,
  uncommon and rare, every one upgradeable at rest sites and events:
  multi-hit, AoE, 0-cost, exhaust, draw/energy engines, gold theft, healing,
  and a **Scorch** burn archetype (Kindlebrand, Funeral Pyre, Backdraft deals
  double/triple the enemy's Scorch, Final Verdict executes Scorched foes).
- **Full combat system** — 3 Energy orbs, draw 5, labelled draw / discard /
  exhaust piles with counts, Block, Strength, Dexterity, Plating, Charge,
  Weak, Vulnerable, Scorch, status cards (Slag, Doubt) enemies stuff into
  your deck, floating damage numbers, combat log, big telegraphed intent
  banners on every enemy ("Attacks 15 × 3", "Applies 2 Weak, 2 Vulnerable",
  "Forging a dying star…").
- **15 enemy kinds** — 12 regular foes across 3 tiers (Cinder Imp, Brass
  Sentinel, Void Wisp, Slag Golem, Star Acolyte, Eclipse Knight, Nebula
  Serpent, Glass Widow, Hollow Oracle, Forge Titan with a charged 24-damage
  blow, Comet Reaper, Aurora Chimera), 2 elites (The Gilded Warden, Starfire
  Hydra), and a **two-phase boss, THE STARFORGE ARCHON** (230 HP; at half
  health he cracks open into Phase 2 with a new move set).
- **14 relics** — Ember Heart, Orrery Lens, Dawn Bell, Comet Fang, Aegis
  Shard, Gilded Purse, Pocket Anvil, Eclipse Veil, Phoenix Seed (revive),
  Star Hourglass, Mirror Shard, Archon Crown, Reliquary Key, Alchemist Flask.
- **6 potions**, clickable mid-combat from the top bar.
- **Branching 12-floor map** — Battle / Elite / Rest / Shop / Event /
  Treasure / Boss rooms with guaranteed-connected paths, glowing reachable
  rooms and a legend; gold economy, shop with cards + relic + potion + card
  removal, rest heal-or-smith, 6 written events with real trade-offs,
  treasure rooms, draft-1-of-3-or-skip rewards, win/death screens with full
  run statistics, deck viewer overlay.
- **Presentation** — hand-drawn inline SVG hero, foes and 40 card emblems on
  a seeded starfield; big legible ivory cards with cost gems, rarity frames
  and keyboard hints; hover-lift and target glow; screen-space damage
  floaters; WebAudio hits, blocks, coins and victory chimes.

## Structure

- `game/index.html` — stage, layout and styling (1280×800, auto-scaling)
- `game/src/data.js` — 40 cards, 15 foes, 14 relics, 6 potions, 6 events
- `game/src/art.js` — all inline SVG art (figures, card emblems, map icons)
- `game/src/game.js` — map generation, combat engine, rooms, rendering, input
- `main.ts` + `vendor/makefun-game.ts` — hand-in program writing the dossier
- `screenshots/` — 4 real 1280×800 renders (combat, map, reward, boss)

Built for make.fun by @ayangg88 — referral code `ye9vf8mj`. Good luck, Keeper:
the Archon attacks 15 × 3 in Phase 2, so draft Block and Scorch early.
MIT licensed; original names, art, sounds and writing throughout.
