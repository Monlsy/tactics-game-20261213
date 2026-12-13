// Ashen Banner — units: creation, per-turn state, and status effects.
// One job: turn a class definition and a spawn into a living unit, and keep
// its turn-local flags (moved / acted / stunned / weakened) honest.

import { CLASSES } from './config.js';

let nextId = 1;

/** Build a unit from a class key and a spawn entry. */
export function makeUnit(cls, spawn) {
  const def = CLASSES[cls];
  const unit = {
    id: nextId,
    key: cls,
    name: spawn.name,
    side: def.side,
    cls: def.name,
    x: spawn.x,
    y: spawn.y,
    hp: def.hp,
    maxHp: def.hp,
    move: def.move,
    attack: def.attack,
    range: def.range,
    defense: def.defense,
    speed: def.speed,
    ability: def.ability ? { ...def.ability, cooldownLeft: 0 } : null,
    // Turn-local state, reset at the start of the unit's turn.
    moved: false,
    acted: false,
    done: false,
    stunned: 0,
    weakened: 0,
    // Render state: pixel position eases toward the tile position.
    px: spawn.x,
    py: spawn.y,
    flash: 0,
    lunge: 0,
  };
  nextId += 1;
  return unit;
}

/** Reset the per-turn flags when a unit's turn begins. */
export function beginTurn(unit) {
  unit.moved = false;
  unit.acted = false;
  unit.done = false;
  if (unit.weakened > 0) unit.weakened -= 1;
}

/** Tick cooldowns and stun at the end of a round. */
export function endRound(unit) {
  if (unit.ability && unit.ability.cooldownLeft > 0) unit.ability.cooldownLeft -= 1;
  if (unit.stunned > 0) unit.stunned -= 1;
}

export function isAlive(unit) {
  return unit.hp > 0;
}

export function hpRatio(unit) {
  return Math.max(0, unit.hp / unit.maxHp);
}

/** Effective attack this turn (weakened costs 2). */
export function effectiveAttack(unit) {
  return Math.max(1, unit.attack - (unit.weakened > 0 ? 2 : 0));
}
