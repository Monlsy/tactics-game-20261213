// Ashen Banner — the world: rules, turns, combat, and the enemy AI.
// One job: everything that is true about a battle, with no drawing in it.
// Rendering reads this state; input writes to it through these methods.

import { COLS, ROWS, TERRAIN, COLORS } from './config.js';
import { makeUnit, isAlive, hpRatio, effectiveAttack, beginTurn, endRound } from './units.js';
import { makeRng } from './random.js';

const key = (x, y) => `${x},${y}`;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export class World {
  constructor(mapDef, seed) {
    this.map = mapDef;
    this.rng = makeRng(seed ?? mapDef.seed);
    this.terrain = mapDef.rows.map((row) => row.split(''));
    for (const b of mapDef.bridge || []) this.terrain[b.y][b.x] = '=';
    this.units = [
      ...mapDef.player.map((s) => makeUnit(s.cls, s)),
      ...mapDef.enemy.map((s) => makeUnit(s.cls, s)),
    ];
    this.round = 1;
    this.log = [`Map ${mapDef.id} — ${mapDef.name}. ${mapDef.briefing}`];
    this.fx = [];
    this.status = 'playing';
    this.stats = { turns: 0, damageDealt: 0, kills: 0, damageTaken: 0 };
    this.order = this.computeOrder();
    this.current = 0;
    this.startTurn();
  }

  // ---- board queries ----

  inBounds(x, y) {
    return x >= 0 && y >= 0 && x < COLS && y < ROWS;
  }

  terrainAt(x, y) {
    return TERRAIN[this.terrain[y][x]];
  }

  unitAt(x, y) {
    return this.units.find((u) => isAlive(u) && u.x === x && u.y === y) || null;
  }

  alive(side) {
    return this.units.filter((u) => isAlive(u) && u.side === side);
  }

  activeUnit() {
    return this.order[this.current] || null;
  }

  computeOrder() {
    return this.units
      .filter(isAlive)
      .slice()
      .sort((a, b) => b.speed - a.speed || (a.side === 'player' ? -1 : 1) || a.id - b.id);
  }

  // ---- movement ----

  /** Tiles the unit can reach this turn: map "x,y" -> movement cost spent. */
  moveRange(unit) {
    const reach = new Map();
    const frontier = [{ x: unit.x, y: unit.y, cost: 0 }];
    reach.set(key(unit.x, unit.y), 0);
    while (frontier.length > 0) {
      const cur = frontier.shift();
      for (const [dx, dy] of DIRS) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        if (!this.inBounds(nx, ny)) continue;
        const t = this.terrainAt(nx, ny);
        if (!t.passable) continue;
        const occ = this.unitAt(nx, ny);
        if (occ && occ !== unit) continue;
        const cost = cur.cost + t.cost;
        if (cost > unit.move) continue;
        const k = key(nx, ny);
        if (!reach.has(k) || reach.get(k) > cost) {
          reach.set(k, cost);
          frontier.push({ x: nx, y: ny, cost });
        }
      }
    }
    reach.delete(key(unit.x, unit.y));
    return reach;
  }

  /** Manhattan distance. */
  dist(a, b) {
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  }

  /** Ranged attacks need a clear line (rocks block sight). */
  lineOfSight(a, b) {
    let x0 = a.x;
    let y0 = a.y;
    const dx = Math.abs(b.x - a.x);
    const dy = Math.abs(b.y - a.y);
    const sx = a.x < b.x ? 1 : -1;
    const sy = a.y < b.y ? 1 : -1;
    let err = dx - dy;
    for (;;) {
      if (!(x0 === a.x && y0 === a.y) && !(x0 === b.x && y0 === b.y)) {
        if (this.terrainAt(x0, y0).blocksSight) return false;
      }
      if (x0 === b.x && y0 === b.y) return true;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        x0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  /** Enemy units this unit could attack from where it stands. */
  attackTargets(unit) {
    return this.units.filter((u) => {
      if (!isAlive(u) || u.side === unit.side) return false;
      if (this.dist(unit, u) > unit.range) return false;
      if (unit.range > 1 && !this.lineOfSight(unit, u)) return false;
      return true;
    });
  }

  /** Tiles within the unit's attack range (for the red overlay). */
  attackTiles(unit) {
    const tiles = [];
    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        if (this.dist(unit, { x, y }) > unit.range) continue;
        if (unit.range > 1 && !this.lineOfSight(unit, { x, y })) continue;
        tiles.push({ x, y });
      }
    }
    return tiles;
  }

  // ---- combat ----

  /** Hit chance and damage for `att` striking `def`, with the reasons why. */
  previewAttack(att, def) {
    const t = this.terrainAt(def.x, def.y);
    let hit = 88;
    const notes = [];
    if (this.terrainAt(att.x, att.y).attackBonus) {
      hit += 5;
      notes.push('high ground +5%');
    }
    if (t.rangedDefense && att.range > 1) {
      hit -= 12;
      notes.push('forest cover −12%');
    }
    if (att.range > 1 && this.adjacentToRock(def)) {
      hit -= 8;
      notes.push('rock cover −8%');
    }
    hit = Math.max(40, Math.min(98, hit));
    const damage = Math.max(1, effectiveAttack(att) - def.defense);
    return { hit, damage, notes };
  }

  adjacentToRock(unit) {
    return DIRS.some(([dx, dy]) => {
      const nx = unit.x + dx;
      const ny = unit.y + dy;
      return this.inBounds(nx, ny) && this.terrainAt(nx, ny).blocksSight;
    });
  }

  /** Resolve one attack. Returns what happened, for the log and the fx. */
  resolveAttack(att, def) {
    const { hit, damage, notes } = this.previewAttack(att, def);
    const roll = Math.floor(this.rng.next() * 100) + 1;
    att.lunge = 1;
    def.flash = 1;
    if (roll > hit) {
      const why = notes.length > 0 ? ` (${notes.join(', ')})` : '';
      this.say(`${att.name} attacks ${def.name} — MISS${why}.`);
      this.addFx(def, 'MISS', '#ffffff');
      return { hit: false, damage: 0 };
    }
    def.hp = Math.max(0, def.hp - damage);
    const shown = def.defense > 0 ? `${damage} (armour −${def.defense})` : `${damage}`;
    this.say(`${att.name} hits ${def.name} for ${shown}.`);
    this.addFx(def, `-${damage}`, def.side === 'enemy' ? '#ffd34d' : '#ff6b5e');
    if (att.side === 'player') this.stats.damageDealt += damage;
    else this.stats.damageTaken += damage;
    if (!isAlive(def)) {
      this.say(`${def.name} falls!`);
      if (att.side === 'player') this.stats.kills += 1;
    }
    this.checkEnd();
    return { hit: true, damage };
  }

  /** Deal `damage` to `def` without a hit roll (abilities). */
  dealDamage(src, def, damage, label) {
    def.hp = Math.max(0, def.hp - damage);
    def.flash = 1;
    this.say(`${label} hits ${def.name} for ${damage}.`);
    this.addFx(def, `-${damage}`, '#ffb347');
    if (src.side === 'player') this.stats.damageDealt += damage;
    else this.stats.damageTaken += damage;
    if (!isAlive(def)) {
      this.say(`${def.name} falls!`);
      if (src.side === 'player') this.stats.kills += 1;
    }
    this.checkEnd();
  }

  // ---- actions the player (or the AI) takes on a turn ----

  moveUnit(unit, x, y) {
    if (unit.moved) return false;
    if (!this.moveRange(unit).has(key(x, y))) return false;
    unit.x = x;
    unit.y = y;
    unit.moved = true;
    return true;
  }

  attack(unit, target) {
    if (unit.acted) return false;
    if (!this.attackTargets(unit).includes(target)) return false;
    unit.acted = true;
    this.resolveAttack(unit, target);
    return true;
  }

  /** Tiles an ability may target, given its kind. */
  abilityTiles(unit) {
    const ab = unit.ability;
    if (!ab || ab.cooldownLeft > 0 || unit.acted) return [];
    const tiles = [];
    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        const d = this.dist(unit, { x, y });
        if (d > ab.range) continue;
        if (ab.kind === 'bash' || ab.kind === 'slam') {
          if (d !== 1) continue;
          const t = this.unitAt(x, y);
          if (!t || t.side === unit.side) continue;
        }
        if (ab.kind === 'line') {
          if (x !== unit.x && y !== unit.y) continue;
          if (d === 0) continue;
        }
        if (ab.kind === 'heal') {
          const t = this.unitAt(x, y);
          if (!t || t.side !== unit.side || t.hp >= t.maxHp) continue;
        }
        tiles.push({ x, y });
      }
    }
    return tiles;
  }

  useAbility(unit, x, y) {
    const ab = unit.ability;
    if (!ab || ab.cooldownLeft > 0 || unit.acted) return false;
    if (!this.abilityTiles(unit).some((t) => t.x === x && t.y === y)) return false;
    unit.acted = true;
    ab.cooldownLeft = ab.cooldown;
    if (ab.kind === 'bash') {
      const t = this.unitAt(x, y);
      this.dealDamage(unit, t, 5, `${unit.name}'s Shield Bash`);
      t.stunned = 1;
      this.say(`${t.name} is stunned and loses its next turn.`);
    } else if (ab.kind === 'slam') {
      const t = this.unitAt(x, y);
      this.dealDamage(unit, t, 14, `${unit.name}'s Slam`);
    } else if (ab.kind === 'line') {
      const hits = [];
      const dx = Math.sign(x - unit.x);
      const dy = Math.sign(y - unit.y);
      let cx = unit.x + dx;
      let cy = unit.y + dy;
      while (this.inBounds(cx, cy) && this.dist(unit, { x: cx, y: cy }) <= ab.range) {
        const t = this.unitAt(cx, cy);
        if (t && t.side !== unit.side) hits.push(t);
        if (this.terrainAt(cx, cy).blocksSight) break;
        cx += dx;
        cy += dy;
      }
      if (hits.length === 0) this.say(`${unit.name}'s Piercing Shot finds no one.`);
      for (const t of hits) this.dealDamage(unit, t, 8, `${unit.name}'s Piercing Shot`);
    } else if (ab.kind === 'burst') {
      const hits = this.units.filter(
        (u) => isAlive(u) && u.side !== unit.side && Math.abs(u.x - x) <= 1 && Math.abs(u.y - y) <= 1,
      );
      if (hits.length === 0) this.say(`${unit.name}'s Ember Burst scorches empty ground.`);
      for (const t of hits) this.dealDamage(unit, t, 7, `${unit.name}'s Ember Burst`);
    } else if (ab.kind === 'heal') {
      const t = this.unitAt(x, y);
      const healed = Math.min(t.maxHp - t.hp, 12);
      t.hp += healed;
      this.say(`${unit.name} mends ${t.name} for ${healed}.`);
      this.addFx(t, `+${healed}`, '#5edc82');
    } else if (ab.kind === 'hex') {
      const t = this.unitAt(x, y);
      this.dealDamage(unit, t, 6, `${unit.name}'s Cinder Hex`);
      t.weakened = 1;
      this.say(`${t.name} is weakened (−2 attack next turn).`);
    }
    return true;
  }

  // ---- turn order ----

  startTurn() {
    const unit = this.activeUnit();
    if (!unit) return;
    beginTurn(unit);
    this.stats.turns += 1;
    if (unit.stunned > 0) {
      this.say(`${unit.name} is stunned and loses the turn.`);
      this.endUnitTurn();
    }
  }

  endUnitTurn() {
    const unit = this.activeUnit();
    if (unit) unit.done = true;
    this.current += 1;
    if (this.current >= this.order.length) {
      this.order.forEach(endRound);
      this.order = this.computeOrder();
      this.current = 0;
      this.round += 1;
      this.say(`— Round ${this.round} —`);
    }
    this.checkEnd();
    if (this.status === 'playing') this.startTurn();
  }

  /** Wait (do nothing) ends the active unit's turn. */
  wait() {
    const unit = this.activeUnit();
    if (!unit) return;
    this.endUnitTurn();
  }

  checkEnd() {
    if (this.status !== 'playing') return;
    if (this.alive('enemy').length === 0) {
      this.status = 'victory';
      this.say(`Victory! ${this.map.name} is yours.`);
    } else if (this.alive('player').length === 0) {
      this.status = 'defeat';
      this.say('Your squad has fallen. The banner is lost… for now.');
    }
  }

  // ---- the enemy AI (and the autopilot that plays both sides) ----

  /** Use the unit's ability when it clearly pays off. Returns true if used. */
  tryAbility(unit) {
    const ab = unit.ability;
    if (!ab || ab.cooldownLeft > 0 || unit.acted) return false;
    if (ab.kind === 'bash') {
      const adj = this.attackTargets(unit).filter((t) => this.dist(unit, t) === 1);
      if (adj.length > 0) return this.useAbility(unit, adj[0].x, adj[0].y);
      return false;
    }
    if (ab.kind === 'slam' || ab.kind === 'hex') {
      const targets = this.attackTargets(unit);
      if (targets.length > 0) return this.useAbility(unit, targets[0].x, targets[0].y);
      return false;
    }
    if (ab.kind === 'line') {
      // A row or column with foes in it, preferring two or more.
      let best = null;
      for (const [dx, dy] of DIRS) {
        const foes = [];
        let cx = unit.x + dx;
        let cy = unit.y + dy;
        while (this.inBounds(cx, cy) && this.dist(unit, { x: cx, y: cy }) <= ab.range) {
          const t = this.unitAt(cx, cy);
          if (t && t.side !== unit.side) foes.push(t);
          if (this.terrainAt(cx, cy).blocksSight) break;
          cx += dx;
          cy += dy;
        }
        if (foes.length > 0 && (!best || foes.length > best.foes.length)) {
          best = { foes, target: foes[foes.length - 1] };
        }
      }
      const plain = this.attackTargets(unit).length > 0;
      if (best && (best.foes.length >= 2 || !plain)) {
        return this.useAbility(unit, best.target.x, best.target.y);
      }
      return false;
    }
    if (ab.kind === 'burst') {
      let best = null;
      for (let y = 0; y < ROWS; y += 1) {
        for (let x = 0; x < COLS; x += 1) {
          if (this.dist(unit, { x, y }) > ab.range) continue;
          const count = this.units.filter(
            (u) => isAlive(u) && u.side !== unit.side && Math.abs(u.x - x) <= 1 && Math.abs(u.y - y) <= 1,
          ).length;
          if (count > 0 && (!best || count > best.count)) best = { x, y, count };
        }
      }
      const plain = this.attackTargets(unit).length > 0;
      if (best && (best.count >= 2 || !plain)) return this.useAbility(unit, best.x, best.y);
      return false;
    }
    if (ab.kind === 'heal') {
      const hurt = this.alive(unit.side)
        .filter((u) => u.hp < u.maxHp && this.dist(unit, u) <= ab.range)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (hurt) return this.useAbility(unit, hurt.x, hurt.y);
      return false;
    }
    return false;
  }

  /** One AI turn for `unit`: move toward the nearest foe, then strike. */
  aiTakeTurn(unit) {
    const foes = this.alive(unit.side === 'player' ? 'enemy' : 'player');
    if (foes.length === 0) return;
    // 1. An ability that pays off beats a plain attack.
    if (this.tryAbility(unit)) return;
    // 2. Attack now if something is already in range: weakest first.
    let targets = this.attackTargets(unit);
    if (targets.length === 0 && !unit.moved) {
      // 3. Otherwise walk toward the nearest foe, stopping where a strike lands.
      const goal = this.nearestFoe(unit, foes);
      const reach = this.moveRange(unit);
      let best = null;
      let bestScore = Infinity;
      for (const [k] of reach) {
        const [x, y] = k.split(',').map(Number);
        const d = Math.abs(x - goal.x) + Math.abs(y - goal.y);
        const inRange = d <= unit.range && (unit.range === 1 || this.clearLine({ x, y }, goal));
        const score = inRange ? d - 100 : d;
        if (score < bestScore) {
          bestScore = score;
          best = { x, y };
        }
      }
      if (best) this.moveUnit(unit, best.x, best.y);
      if (this.tryAbility(unit)) return;
      targets = this.attackTargets(unit);
    }
    if (targets.length > 0) {
      targets.sort((a, b) => a.hp - b.hp || a.id - b.id);
      this.attack(unit, targets[0]);
      return;
    }
    // Nothing to hit: a healer tops up a hurt ally instead of idling.
    this.tryAbility(unit);
  }

  nearestFoe(unit, foes) {
    let best = foes[0];
    let bestD = Infinity;
    for (const f of foes) {
      const d = this.dist(unit, f);
      if (d < bestD) {
        bestD = d;
        best = f;
      }
    }
    return best;
  }

  clearLine(a, b) {
    return this.lineOfSight(a, b);
  }

  /** Play the active unit with the AI (used by screenshots and the demo). */
  autopilotStep() {
    const unit = this.activeUnit();
    if (!unit || this.status !== 'playing') return false;
    this.aiTakeTurn(unit);
    this.endUnitTurn();
    return true;
  }

  // ---- log and floating text ----

  say(text) {
    this.log.push(text);
    if (this.log.length > 60) this.log.shift();
  }

  addFx(unit, text, color) {
    this.fx.push({ x: unit.x, y: unit.y, text, color, t: 0 });
    if (this.fx.length > 24) this.fx.shift();
  }

  /** Advance floating text and unit easing. `dt` is seconds. */
  update(dt) {
    for (const f of this.fx) f.t += dt;
    this.fx = this.fx.filter((f) => f.t < 1.1);
    for (const u of this.units) {
      u.px += (u.x - u.px) * Math.min(1, dt * 10);
      u.py += (u.y - u.py) * Math.min(1, dt * 10);
      if (u.flash > 0) u.flash = Math.max(0, u.flash - dt * 3);
      if (u.lunge > 0) u.lunge = Math.max(0, u.lunge - dt * 4);
    }
  }

  /** Snap every unit's render position to its tile (screenshot mode). */
  snap() {
    for (const u of this.units) {
      u.px = u.x;
      u.py = u.y;
      u.flash = 0;
      u.lunge = 0;
    }
    this.fx = [];
  }
}
