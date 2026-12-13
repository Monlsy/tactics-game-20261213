// Ashen Banner — boot and the game loop.
// One job: own the screens, wire input to the world, and run the enemy turns.
// The world holds the rules; the renderer holds the pixels; this holds the rest.

import { World } from './world.js';
import { MAPS } from './maps.js';
import { drawGame } from './render.js';
import { attachInput } from './input.js';
import { sfx, toggleMuted, isMuted } from './audio.js';
import { buildShot } from './shots.js';
import { isAlive } from './units.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1');

let mapIndex = 0;
let world;
let ui;

function newUi(screen) {
  return {
    selected: null,
    hover: null,
    abilityOn: false,
    preview: null,
    message: '',
    screen,
    mapIndex,
    muted: isMuted(),
  };
}

function startMap(index, screen = 'play') {
  mapIndex = index;
  world = new World(MAPS[index], MAPS[index].seed);
  ui = newUi(screen);
  selectActiveUnit();
}

function selectActiveUnit() {
  const active = world.activeUnit();
  if (active && active.side === 'player' && world.status === 'playing') {
    ui.selected = active;
    ui.abilityOn = false;
    ui.preview = null;
  }
}

function afterWorldChange() {
  if (world.status === 'victory') {
    ui.screen = 'victory';
    sfx.victory();
  } else if (world.status === 'defeat') {
    ui.screen = 'defeat';
    sfx.defeat();
  }
}

function refreshPreview() {
  ui.preview = null;
  const active = world.activeUnit();
  if (!ui.hover || !active || active.side !== 'player' || world.status !== 'playing') return;
  const target = world.unitAt(ui.hover.x, ui.hover.y);
  if (target && target.side === 'enemy' && world.attackTargets(active).includes(target)) {
    ui.preview = { target, ...world.previewAttack(active, target) };
  }
}

// ---- shot mode: one deterministic frame, no interaction, no animation ----
if (shotName) {
  const built = buildShot(shotName, seed);
  world = built.world;
  ui = built.ui;
  ui.muted = true;
  drawGame(ctx, world, ui);
  document.title = `Ashen Banner — shot ${shotName}`;
} else {
  startMap(0, 'title');
  let last = performance.now();
  let aiTimer = 0;

  attachInput(canvas, {
    onTileClick(x, y) {
      if (ui.screen !== 'play') {
        advanceScreen();
        return;
      }
      if (world.status !== 'playing') return;
      const active = world.activeUnit();
      if (!active || active.side !== 'player') return;
      const clicked = world.unitAt(x, y);
      // Ability targeting first.
      if (ui.abilityOn && active.ability && active.ability.cooldownLeft === 0) {
        if (world.useAbility(active, x, y)) {
          sfx.ability();
          ui.abilityOn = false;
          ui.message = `${active.name} used ${active.ability.name}.`;
          afterWorldChange();
        }
        return;
      }
      // Attack a foe in range.
      if (clicked && clicked.side === 'enemy' && world.attackTargets(active).includes(clicked)) {
        const before = clicked.hp;
        if (world.attack(active, clicked)) {
          if (clicked.hp < before) sfx.hit();
          else sfx.miss();
          afterWorldChange();
        }
        return;
      }
      // Move to a reachable tile.
      if (!clicked && !active.moved && world.moveUnit(active, x, y)) {
        sfx.move();
        return;
      }
      // Select a unit (your own, or any unit to inspect its card).
      if (clicked) {
        ui.selected = clicked;
        ui.abilityOn = false;
        if (clicked === active) sfx.select();
        refreshPreview();
      }
    },
    onTileHover(tile) {
      ui.hover = tile;
      refreshPreview();
    },
    onScreenClick() {
      if (ui.screen !== 'play') advanceScreen();
    },
    onEndTurn() {
      if (ui.screen !== 'play' || world.status !== 'playing') return;
      const active = world.activeUnit();
      if (!active || active.side !== 'player') return;
      world.endUnitTurn();
      ui.abilityOn = false;
      ui.preview = null;
      selectActiveUnit();
      sfx.turn();
    },
    onWait() {
      const active = world.activeUnit();
      if (active && active.side === 'player' && world.status === 'playing') {
        world.endUnitTurn();
        selectActiveUnit();
      }
    },
    onCycle() {
      if (ui.screen !== 'play') return;
      const players = world.alive('player');
      if (players.length === 0) return;
      const idx = ui.selected ? players.indexOf(ui.selected) : -1;
      ui.selected = players[(idx + 1) % players.length];
      ui.abilityOn = false;
      refreshPreview();
      sfx.select();
    },
    onAbility() {
      const active = world.activeUnit();
      if (!active || active.side !== 'player' || world.status !== 'playing') return;
      if (!active.ability || active.ability.cooldownLeft > 0 || active.acted) return;
      ui.abilityOn = !ui.abilityOn;
      sfx.select();
    },
    onDeselect() {
      ui.selected = world.activeUnit();
      ui.abilityOn = false;
      ui.preview = null;
    },
    onToggleSound() {
      ui.muted = toggleMuted();
      ui.message = ui.muted ? 'Sound off.' : 'Sound on.';
    },
  });

  function advanceScreen() {
    if (ui.screen === 'title') {
      ui.screen = 'play';
      sfx.turn();
    } else if (ui.screen === 'victory') {
      if (mapIndex < MAPS.length - 1) startMap(mapIndex + 1, 'play');
      else {
        ui.screen = 'campaign';
        sfx.victory();
      }
    } else if (ui.screen === 'defeat') {
      startMap(mapIndex, 'play');
    } else if (ui.screen === 'campaign') {
      startMap(0, 'title');
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    world.update(dt);
    // Enemy turns resolve on a short beat so the player can follow them.
    const active = world.activeUnit();
    if (ui.screen === 'play' && world.status === 'playing' && active && active.side === 'enemy') {
      aiTimer += dt;
      if (aiTimer > 0.55) {
        aiTimer = 0;
        world.aiTakeTurn(active);
        world.endUnitTurn();
        selectActiveUnit();
        afterWorldChange();
      }
    } else {
      aiTimer = 0;
    }
    drawGame(ctx, world, ui);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
