// Ashen Banner — screenshot scenes behind ?shot=start|play|mid|end.
// One job: stage a real frame of real play. Each scene plays the rules
// forward from a fresh world with the autopilot (the same AI that plays the
// enemy), so the frame is what play looks like, and the same seed always
// gives the same frame. No state is faked: an end scene is a battle the
// autopilot actually won.

import { World } from './world.js';
import { MAPS } from './maps.js';
import { isAlive } from './units.js';

function freshUi(mapIndex) {
  return {
    selected: null,
    hover: null,
    abilityOn: false,
    preview: null,
    message: '',
    screen: 'play',
    mapIndex,
    muted: true,
  };
}

/** Drive the autopilot for up to `maxSteps` unit-turns, stopping early. */
function drive(world, maxSteps, stopWhen) {
  for (let i = 0; i < maxSteps; i += 1) {
    if (world.status !== 'playing') break;
    if (stopWhen && stopWhen(world)) break;
    world.autopilotStep();
  }
  world.snap();
}

/** A player unit is active and can strike something. */
function playerCanStrike(world) {
  const u = world.activeUnit();
  return (
    u && u.side === 'player' && world.status === 'playing' && world.attackTargets(u).length > 0
  );
}

function selectActive(world, ui) {
  const u = world.activeUnit();
  if (u && u.side === 'player') ui.selected = u;
  return u;
}

/**
 * Build one screenshot scene. Returns { world, ui }.
 * `seed` shifts the battle's dice; scenes that need a win try seeds in order.
 */
export function buildShot(shot, seed) {
  const s = seed ?? 1;
  if (shot === 'start') {
    const world = new World(MAPS[0], MAPS[0].seed + s);
    const ui = freshUi(0);
    drive(world, 2, () => playerCanStrike(world) || world.activeUnit()?.side === 'player');
    selectActive(world, ui);
    world.snap();
    return { world, ui };
  }
  if (shot === 'play') {
    const world = new World(MAPS[0], MAPS[0].seed + s);
    const ui = freshUi(0);
    drive(world, 80, playerCanStrike);
    const u = selectActive(world, ui);
    if (u) {
      const targets = world.attackTargets(u).slice().sort((a, b) => a.hp - b.hp);
      if (targets.length > 0) {
        const t = targets[0];
        ui.preview = { target: t, ...world.previewAttack(u, t) };
        ui.hover = { x: t.x, y: t.y };
      }
    }
    world.snap();
    return { world, ui };
  }
  if (shot === 'mid') {
    const world = new World(MAPS[1], MAPS[1].seed + s);
    const ui = freshUi(1);
    const abilityReady = (w) => {
      const u = w.activeUnit();
      return (
        u && u.side === 'player' && u.ability && u.ability.cooldownLeft === 0 && !u.acted &&
        w.abilityTiles(u).length > 0
      );
    };
    drive(world, 60, abilityReady);
    const u = selectActive(world, ui);
    if (u && u.ability && u.ability.cooldownLeft === 0 && !u.acted) {
      const tiles = world.abilityTiles(u);
      if (tiles.length > 0) {
        ui.abilityOn = true;
        ui.hover = tiles[0];
      }
    }
    world.snap();
    return { world, ui };
  }
  if (shot === 'end') {
    // Try seeds until the autopilot wins map 3 outright.
    for (let extra = 0; extra < 12; extra += 1) {
      const world = new World(MAPS[2], MAPS[2].seed + s + extra);
      const ui = freshUi(2);
      drive(world, 600, (w) => w.status !== 'playing');
      if (world.status === 'victory') {
        ui.screen = 'victory';
        world.snap();
        return { world, ui };
      }
    }
    // Fallback: the closest the autopilot got, shown mid-battle.
    const world = new World(MAPS[2], MAPS[2].seed + s);
    const ui = freshUi(2);
    drive(world, 60);
    selectActive(world, ui);
    world.snap();
    return { world, ui };
  }
  // Unknown shot: the title screen.
  const world = new World(MAPS[0], MAPS[0].seed + s);
  const ui = freshUi(0);
  ui.screen = 'title';
  world.snap();
  return { world, ui };
}

export { isAlive };
