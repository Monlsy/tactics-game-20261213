// Ashen Banner — rendering: every pixel the player sees.
// One job: draw the board, the units, the overlays and the panels from the
// world's state. It never changes the world.

import { TILE, COLS, ROWS, BOARD_X, BOARD_Y, CANVAS_W, CANVAS_H, COLORS, TERRAIN } from './config.js';
import { isAlive, hpRatio } from './units.js';

const FONT = (px, weight = 700) => `${weight} ${px}px "Trebuchet MS", Verdana, sans-serif`;

/** Board pixel of a tile's top-left corner. */
export function tilePx(x, y) {
  return { x: BOARD_X + x * TILE, y: BOARD_Y + y * TILE };
}

export function drawGame(ctx, world, ui) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawBackdrop(ctx);
  drawTopBar(ctx, world, ui);
  drawTurnOrder(ctx, world);
  drawBoard(ctx, world, ui);
  drawUnits(ctx, world, ui);
  drawFx(ctx, world);
  drawRightPanel(ctx, world, ui);
  drawBottomBar(ctx, world, ui);
  if (ui.screen === 'title') drawTitle(ctx, ui);
  if (ui.screen === 'victory') drawVictory(ctx, world, ui);
  if (ui.screen === 'defeat') drawDefeat(ctx, ui);
  if (ui.screen === 'campaign') drawCampaign(ctx, ui);
}

function drawBackdrop(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  g.addColorStop(0, '#232833');
  g.addColorStop(1, '#171a21');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

function drawTopBar(ctx, world, ui) {
  ctx.fillStyle = '#10131a';
  ctx.fillRect(0, 0, CANVAS_W, 64);
  ctx.fillStyle = COLORS.gold;
  ctx.font = FONT(26);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('⚔ ASHEN BANNER', 24, 33);
  ctx.fillStyle = COLORS.dim;
  ctx.font = FONT(15, 400);
  ctx.fillText(`Map ${world.map.id}/3 — ${world.map.name}`, 330, 34);
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.ink;
  ctx.font = FONT(17);
  const phase = world.status === 'playing'
    ? (world.activeUnit()?.side === 'player' ? 'YOUR TURN' : 'ENEMY TURN')
    : world.status.toUpperCase();
  ctx.fillText(`Round ${world.round}  ·  ${phase}`, CANVAS_W - 24, 34);
  ctx.fillStyle = COLORS.panelEdge;
  ctx.fillRect(0, 63, CANVAS_W, 1);
}

function drawTurnOrder(ctx, world) {
  ctx.fillStyle = COLORS.dim;
  ctx.font = FONT(12);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('TURN ORDER', 24, 84);
  let x = 130;
  const order = world.order;
  const LETTER = { vanguard: 'V', ranger: 'R', arcanist: 'A', cleric: 'C', grunt: 'G', skirmisher: 'K', hexer: 'H', brute: 'B' };
  order.forEach((u, i) => {
    const active = i === world.current && world.status === 'playing';
    const dead = !isAlive(u);
    ctx.globalAlpha = dead ? 0.35 : active ? 1 : 0.75;
    ctx.fillStyle = u.side === 'player' ? COLORS.player : COLORS.enemy;
    roundRect(ctx, x, 70, 30, 30, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = FONT(13);
    ctx.textAlign = 'center';
    ctx.fillText(LETTER[u.key] || u.name[0], x + 15, 86);
    if (active) {
      ctx.strokeStyle = COLORS.select;
      ctx.lineWidth = 2;
      roundRect(ctx, x - 2, 68, 34, 34, 7);
      ctx.stroke();
    }
    if (u.stunned > 0) {
      ctx.fillStyle = '#ffd34d';
      ctx.font = FONT(11);
      ctx.fillText('z', x + 15, 66);
    }
    x += 36;
    if (i < order.length - 1) {
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = COLORS.dim;
      ctx.font = FONT(13);
      ctx.fillText('›', x - 4, 86);
    }
  });
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawBoard(ctx, world, ui) {
  // Board frame.
  ctx.fillStyle = '#10131a';
  roundRect(ctx, BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16, 10);
  ctx.fill();
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      const t = world.terrainAt(x, y);
      const p = tilePx(x, y);
      ctx.fillStyle = (x + y) % 2 === 0 ? COLORS.boardA : COLORS.boardB;
      ctx.fillRect(p.x, p.y, TILE, TILE);
      drawTerrain(ctx, t, p);
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 1;
      ctx.strokeRect(p.x + 0.5, p.y + 0.5, TILE - 1, TILE - 1);
    }
  }
  drawOverlays(ctx, world, ui);
}

function drawTerrain(ctx, t, p) {
  if (t.name === 'Forest') {
    ctx.fillStyle = COLORS.forest;
    ctx.fillRect(p.x, p.y, TILE, TILE);
    ctx.fillStyle = '#2c4f26';
    ctx.beginPath();
    ctx.arc(p.x + 20, p.y + 26, 12, 0, Math.PI * 2);
    ctx.arc(p.x + 44, p.y + 38, 13, 0, Math.PI * 2);
    ctx.arc(p.x + 32, p.y + 48, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#557f43';
    ctx.beginPath();
    ctx.arc(p.x + 20, p.y + 22, 7, 0, Math.PI * 2);
    ctx.arc(p.x + 44, p.y + 34, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (t.name === 'High ground') {
    ctx.fillStyle = COLORS.hill;
    ctx.fillRect(p.x, p.y, TILE, TILE);
    ctx.fillStyle = '#6d5638';
    ctx.beginPath();
    ctx.moveTo(p.x + 10, p.y + 50);
    ctx.lineTo(p.x + 32, p.y + 18);
    ctx.lineTo(p.x + 54, p.y + 50);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c9b18a';
    ctx.beginPath();
    ctx.moveTo(p.x + 26, p.y + 30);
    ctx.lineTo(p.x + 32, p.y + 18);
    ctx.lineTo(p.x + 38, p.y + 30);
    ctx.closePath();
    ctx.fill();
  } else if (t.name === 'River') {
    ctx.fillStyle = COLORS.water;
    ctx.fillRect(p.x, p.y, TILE, TILE);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x + 8, p.y + 22);
    ctx.quadraticCurveTo(p.x + 32, p.y + 14, p.x + 56, p.y + 22);
    ctx.moveTo(p.x + 8, p.y + 44);
    ctx.quadraticCurveTo(p.x + 32, p.y + 36, p.x + 56, p.y + 44);
    ctx.stroke();
  } else if (t.name === 'Rock') {
    ctx.fillStyle = COLORS.rock;
    ctx.fillRect(p.x, p.y, TILE, TILE);
    ctx.fillStyle = '#565b62';
    ctx.beginPath();
    ctx.moveTo(p.x + 8, p.y + 52);
    ctx.lineTo(p.x + 20, p.y + 16);
    ctx.lineTo(p.x + 40, p.y + 10);
    ctx.lineTo(p.x + 56, p.y + 52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a8f96';
    ctx.beginPath();
    ctx.moveTo(p.x + 20, p.y + 16);
    ctx.lineTo(p.x + 40, p.y + 10);
    ctx.lineTo(p.x + 34, p.y + 30);
    ctx.lineTo(p.x + 24, p.y + 30);
    ctx.closePath();
    ctx.fill();
  } else if (t.name === 'Road' || t.name === 'Bridge') {
    ctx.fillStyle = COLORS.road;
    ctx.fillRect(p.x, p.y, TILE, TILE);
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.fillRect(p.x, p.y + 30, TILE, 4);
  }
}

function drawOverlays(ctx, world, ui) {
  const sel = ui.selected;
  if (!sel || !isAlive(sel) || world.status !== 'playing') return;
  const active = world.activeUnit();
  if (active !== sel) return;
  // Move range.
  if (!sel.moved) {
    ctx.fillStyle = COLORS.move;
    for (const k of world.moveRange(sel).keys()) {
      const [x, y] = k.split(',').map(Number);
      const p = tilePx(x, y);
      ctx.fillRect(p.x + 2, p.y + 2, TILE - 4, TILE - 4);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.arc(p.x + TILE / 2, p.y + TILE / 2, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.move;
    }
  }
  // Attack range.
  if (!sel.acted) {
    ctx.fillStyle = COLORS.attack;
    for (const t of world.attackTiles(sel)) {
      const target = world.unitAt(t.x, t.y);
      if (target && target.side !== sel.side) {
        const p = tilePx(t.x, t.y);
        ctx.fillRect(p.x + 2, p.y + 2, TILE - 4, TILE - 4);
      }
    }
    // Ability range.
    if (ui.abilityOn && sel.ability && sel.ability.cooldownLeft === 0) {
      ctx.fillStyle = COLORS.ability;
      for (const t of world.abilityTiles(sel)) {
        const p = tilePx(t.x, t.y);
        ctx.fillRect(p.x + 2, p.y + 2, TILE - 4, TILE - 4);
      }
    }
  }
  // Selected tile + hover.
  const sp = tilePx(sel.x, sel.y);
  ctx.strokeStyle = COLORS.select;
  ctx.lineWidth = 3;
  ctx.strokeRect(sp.x + 2, sp.y + 2, TILE - 4, TILE - 4);
  if (ui.hover) {
    const hp = tilePx(ui.hover.x, ui.hover.y);
    ctx.fillStyle = COLORS.hover;
    ctx.fillRect(hp.x + 2, hp.y + 2, TILE - 4, TILE - 4);
  }
  // Damage preview on the hovered enemy.
  if (ui.preview) {
    const p = tilePx(ui.preview.target.x, ui.preview.target.y);
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    roundRect(ctx, p.x - 6, p.y - 30, 76, 26, 6);
    ctx.fill();
    ctx.fillStyle = ui.preview.hit >= 70 ? '#7dff9b' : '#ffb347';
    ctx.font = FONT(13);
    ctx.textAlign = 'center';
    ctx.fillText(`${ui.preview.hit}% · ${ui.preview.damage} dmg`, p.x + 32, p.y - 17);
    ctx.textAlign = 'left';
  }
}

function drawUnits(ctx, world, ui) {
  const ordered = world.units.filter(isAlive).slice().sort((a, b) => a.py - b.py);
  for (const u of ordered) {
    const cx = BOARD_X + (u.px + 0.5) * TILE + (u.lunge > 0 ? u.lunge * 8 : 0);
    const cy = BOARD_Y + (u.py + 0.5) * TILE;
    drawUnit(ctx, u, cx, cy, ui);
  }
}

function drawUnit(ctx, u, cx, cy, ui) {
  const side = u.side === 'player' ? COLORS.player : COLORS.enemy;
  const dark = u.side === 'player' ? COLORS.playerDark : COLORS.enemyDark;
  const r = 24;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 20, 20, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Token.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = side;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  if (u.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${u.flash * 0.7})`;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Class silhouette, in white.
  ctx.strokeStyle = '#fff';
  ctx.fillStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  drawClassGlyph(ctx, u.key, cx, cy);
  // Active-unit ring.
  if (ui.selected === u) {
    ctx.strokeStyle = COLORS.select;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  // HP bar.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, cx - 22, cy + 28, 44, 7, 3);
  ctx.fill();
  ctx.fillStyle = hpRatio(u) > 0.5 ? '#5edc82' : hpRatio(u) > 0.25 ? '#ffb347' : '#ff6b5e';
  roundRect(ctx, cx - 22, cy + 28, 44 * hpRatio(u), 7, 3);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = FONT(10);
  ctx.textAlign = 'center';
  ctx.fillText(`${u.hp}/${u.maxHp}`, cx, cy + 27);
  ctx.textAlign = 'left';
  // Status marks.
  if (u.stunned > 0) {
    ctx.fillStyle = '#ffd34d';
    ctx.font = FONT(16);
    ctx.textAlign = 'center';
    ctx.fillText('✦', cx + 20, cy - 18);
    ctx.textAlign = 'left';
  }
}

function drawClassGlyph(ctx, cls, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  if (cls === 'vanguard') {
    // Shield.
    ctx.beginPath();
    ctx.moveTo(-10, -12);
    ctx.lineTo(10, -12);
    ctx.lineTo(10, 2);
    ctx.quadraticCurveTo(10, 12, 0, 16);
    ctx.quadraticCurveTo(-10, 12, -10, 2);
    ctx.closePath();
    ctx.fill();
  } else if (cls === 'ranger') {
    // Bow and arrow.
    ctx.beginPath();
    ctx.arc(-4, 0, 13, -Math.PI * 0.6, Math.PI * 0.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(12, 0);
    ctx.stroke();
  } else if (cls === 'arcanist') {
    // Staff with orb.
    ctx.beginPath();
    ctx.moveTo(-8, 14);
    ctx.lineTo(8, -12);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(11, -14, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (cls === 'cleric') {
    // Cross and halo.
    ctx.beginPath();
    ctx.ellipse(0, -14, 10, 3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillRect(-2, -8, 4, 20);
    ctx.fillRect(-9, -1, 18, 4);
  } else if (cls === 'grunt') {
    // Spiked helm.
    ctx.beginPath();
    ctx.moveTo(-12, 10);
    ctx.lineTo(-12, -4);
    ctx.lineTo(-6, -12);
    ctx.lineTo(0, -4);
    ctx.lineTo(6, -12);
    ctx.lineTo(12, -4);
    ctx.lineTo(12, 10);
    ctx.closePath();
    ctx.fill();
  } else if (cls === 'skirmisher') {
    // Crossed daggers.
    ctx.beginPath();
    ctx.moveTo(-12, -10);
    ctx.lineTo(12, 12);
    ctx.moveTo(12, -10);
    ctx.lineTo(-12, 12);
    ctx.stroke();
  } else if (cls === 'hexer') {
    // Hood with eyes.
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(13, 10);
    ctx.lineTo(-13, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath();
    ctx.arc(-4, 2, 2, 0, Math.PI * 2);
    ctx.arc(4, 2, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (cls === 'brute') {
    // Horned bulk.
    ctx.beginPath();
    ctx.moveTo(-14, 12);
    ctx.lineTo(-14, -6);
    ctx.quadraticCurveTo(-20, -16, -12, -8);
    ctx.lineTo(12, -8);
    ctx.quadraticCurveTo(20, -16, 14, -6);
    ctx.lineTo(14, 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawFx(ctx, world) {
  ctx.textAlign = 'center';
  for (const f of world.fx) {
    const p = tilePx(f.x, f.y);
    ctx.globalAlpha = Math.max(0, 1 - f.t);
    ctx.fillStyle = f.color;
    ctx.font = FONT(20);
    ctx.fillText(f.text, p.x + TILE / 2, p.y + 20 - f.t * 34);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawRightPanel(ctx, world, ui) {
  const x = 816;
  const w = 440;
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, x, 136, w, 512, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1;
  roundRect(ctx, x, 136, w, 512, 10);
  ctx.stroke();
  const sel = ui.selected && isAlive(ui.selected) ? ui.selected : world.activeUnit();
  let y = 156;
  ctx.fillStyle = COLORS.dim;
  ctx.font = FONT(12);
  ctx.textAlign = 'left';
  ctx.fillText(sel ? 'SELECTED UNIT' : 'NO UNIT SELECTED', x + 16, y);
  y += 26;
  if (sel) {
    ctx.fillStyle = sel.side === 'player' ? COLORS.player : COLORS.enemy;
    roundRect(ctx, x + 16, y, 46, 46, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = FONT(22);
    ctx.textAlign = 'center';
    ctx.fillText(sel.name[0], x + 39, y + 32);
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.ink;
    ctx.font = FONT(19);
    ctx.fillText(`${sel.name} — ${sel.cls}`, x + 74, y + 20);
    ctx.fillStyle = COLORS.dim;
    ctx.font = FONT(13, 400);
    const def = sel.ability ? sel.ability.name : 'No ability';
    ctx.fillText(`HP ${sel.hp}/${sel.maxHp}   Move ${sel.move}   Atk ${sel.attack}   Range ${sel.range}`, x + 74, y + 40);
    y += 62;
    // HP bar.
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    roundRect(ctx, x + 16, y, w - 32, 12, 6);
    ctx.fill();
    ctx.fillStyle = hpRatio(sel) > 0.5 ? '#5edc82' : hpRatio(sel) > 0.25 ? '#ffb347' : '#ff6b5e';
    roundRect(ctx, x + 16, y, (w - 32) * hpRatio(sel), 12, 6);
    ctx.fill();
    y += 30;
    ctx.fillStyle = COLORS.dim;
    ctx.font = FONT(13, 400);
    const blurb = {
      vanguard: 'Holds the line. High health, heavy armour.',
      ranger: 'Long reach. Weak up close, deadly at range.',
      arcanist: 'Area damage. Fragile — keep her guarded.',
      cleric: 'Keeps the squad standing. No squad, no victory.',
      grunt: 'A cinder-born foot soldier.',
      skirmisher: 'Fast, throws jagged shards from two tiles out.',
      hexer: 'Curses from afar. Kill it first.',
      brute: 'A walking wall of slag. Do not let it reach your back line.',
    }[sel.key];
    ctx.fillText(blurb, x + 16, y);
    y += 24;
    if (sel.ability) {
      const ready = sel.ability.cooldownLeft === 0 && !sel.acted;
      ctx.fillStyle = ready ? COLORS.gold : COLORS.dim;
      ctx.font = FONT(14);
      ctx.fillText(
        `Ability [A]: ${sel.ability.name}${ready ? ' — READY' : ` — ${sel.ability.cooldownLeft} turn cooldown`}`,
        x + 16, y,
      );
      y += 20;
      ctx.fillStyle = COLORS.dim;
      ctx.font = FONT(12, 400);
      wrapText(ctx, sel.ability.desc, x + 16, y, w - 32, 16);
      y += 34;
    }
    if (sel.stunned > 0) {
      ctx.fillStyle = '#ffd34d';
      ctx.font = FONT(13);
      ctx.fillText('✦ Stunned — loses its next turn', x + 16, y);
      y += 22;
    }
    if (sel.weakened > 0) {
      ctx.fillStyle = '#ff9d5c';
      ctx.font = FONT(13);
      ctx.fillText('Weakened — −2 attack this turn', x + 16, y);
      y += 22;
    }
  } else {
    ctx.fillStyle = COLORS.dim;
    ctx.font = FONT(14, 400);
    ctx.fillText('Click one of your units to see its card.', x + 16, y + 20);
    y += 60;
  }
  // Battle log.
  const logY = 420;
  ctx.fillStyle = COLORS.dim;
  ctx.font = FONT(12);
  ctx.fillText('BATTLE LOG', x + 16, logY);
  ctx.fillStyle = COLORS.ink;
  ctx.font = FONT(13, 400);
  const lines = world.log.slice(-7);
  lines.forEach((line, i) => {
    ctx.globalAlpha = 0.45 + (0.55 * (i + 1)) / lines.length;
    wrapText(ctx, line, x + 16, logY + 20 + i * 18, w - 32, 18, 1);
  });
  ctx.globalAlpha = 1;
  // Controls.
  ctx.fillStyle = COLORS.dim;
  ctx.font = FONT(12, 400);
  ctx.fillText('Click unit → move (blue) · Click foe in red → attack', x + 16, 612);
  ctx.fillText('A ability · Tab next unit · Space end turn · Esc deselect', x + 16, 630);
}

function wrapText(ctx, text, x, y, maxW, lineH, maxLines = 2) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH);
      lines += 1;
      if (lines >= maxLines) return;
      line = word;
    } else {
      line = test;
    }
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineH);
}

function drawBottomBar(ctx, world, ui) {
  ctx.fillStyle = '#10131a';
  ctx.fillRect(0, 664, CANVAS_W, 136);
  ctx.fillStyle = COLORS.panelEdge;
  ctx.fillRect(0, 663, CANVAS_W, 1);
  ctx.fillStyle = COLORS.gold;
  ctx.font = FONT(14);
  ctx.textAlign = 'left';
  ctx.fillText('OBJECTIVE', 24, 690);
  ctx.fillStyle = COLORS.ink;
  ctx.font = FONT(15, 400);
  const foes = world.alive('enemy').length;
  const friends = world.alive('player').length;
  ctx.fillText(
    `Defeat all ${foes} remaining foe${foes === 1 ? '' : 's'} — your squad: ${friends} standing. ${world.map.briefing}`,
    24, 714,
  );
  ctx.fillStyle = COLORS.dim;
  ctx.font = FONT(13, 400);
  ctx.fillText(ui.message || hintFor(world, ui), 24, 742);
  // End Turn button.
  const active = world.activeUnit();
  const playerTurn = world.status === 'playing' && active && active.side === 'player';
  const bx = 1050;
  const by = 684;
  ctx.fillStyle = playerTurn ? COLORS.gold : '#3a4150';
  roundRect(ctx, bx, by, 190, 52, 10);
  ctx.fill();
  ctx.fillStyle = playerTurn ? '#171a21' : COLORS.dim;
  ctx.font = FONT(17);
  ctx.textAlign = 'center';
  ctx.fillText(playerTurn ? 'END TURN  [Space]' : 'ENEMY TURN…', bx + 95, by + 33);
  ctx.textAlign = 'left';
  // Sound + help.
  ctx.fillStyle = COLORS.dim;
  ctx.font = FONT(13, 400);
  ctx.fillText(ui.muted ? 'Sound: off [M]' : 'Sound: on [M]', 816, 742);
}

function hintFor(world, ui) {
  const active = world.activeUnit();
  if (world.status !== 'playing') return '';
  if (!active) return '';
  if (active.side !== 'player') return `${active.name} is thinking…`;
  if (ui.abilityOn) return `${active.name}'s ${active.ability.name}: pick a highlighted tile.`;
  if (!active.moved && !active.acted) return `${active.name}'s turn — move, then attack or use an ability.`;
  if (!active.acted) return `${active.name} moved — attack a foe in red, or press Space to end its turn.`;
  return `${active.name} is done — press Space or End Turn.`;
}

function dimScreen(ctx) {
  ctx.fillStyle = 'rgba(10,12,16,0.82)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

function drawTitle(ctx, ui) {
  dimScreen(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold;
  ctx.font = FONT(64);
  ctx.fillText('⚔ ASHEN BANNER', CANVAS_W / 2, 220);
  ctx.fillStyle = COLORS.ink;
  ctx.font = FONT(22, 400);
  ctx.fillText('A turn-based tactics battle in three maps', CANVAS_W / 2, 268);
  ctx.fillStyle = COLORS.dim;
  ctx.font = FONT(16, 400);
  ctx.fillText('Four wardens against the Ashen Horde. Move, strike, use the terrain —', CANVAS_W / 2, 320);
  ctx.fillText('and bring every warden home alive.', CANVAS_W / 2, 344);
  ctx.fillStyle = COLORS.gold;
  ctx.font = FONT(20);
  ctx.fillText('CLICK TO BEGIN  ·  Map 1: Ember Ford', CANVAS_W / 2, 420);
  ctx.fillStyle = COLORS.dim;
  ctx.font = FONT(14, 400);
  ctx.fillText('Mouse to select, move and attack  ·  A ability  ·  Tab cycle  ·  Space end turn', CANVAS_W / 2, 470);
  ctx.fillText('Forest hides you from arrows · High ground hits harder · Rocks block sight', CANVAS_W / 2, 496);
  ctx.textAlign = 'left';
}

function drawVictory(ctx, world, ui) {
  dimScreen(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold;
  ctx.font = FONT(52);
  ctx.fillText('VICTORY', CANVAS_W / 2, 250);
  ctx.fillStyle = COLORS.ink;
  ctx.font = FONT(20, 400);
  ctx.fillText(`${world.map.name} is yours. The horde breaks and runs.`, CANVAS_W / 2, 300);
  ctx.fillStyle = COLORS.dim;
  ctx.font = FONT(16, 400);
  const s = world.stats;
  ctx.fillText(
    `Rounds: ${world.round}  ·  Damage dealt: ${s.damageDealt}  ·  Foes felled: ${s.kills}  ·  Damage taken: ${s.damageTaken}`,
    CANVAS_W / 2, 350,
  );
  ctx.fillStyle = COLORS.gold;
  ctx.font = FONT(20);
  ctx.fillText(ui.mapIndex < 2 ? 'CLICK FOR THE NEXT MAP' : 'CLICK TO FINISH THE CAMPAIGN', CANVAS_W / 2, 430);
  ctx.textAlign = 'left';
}

function drawDefeat(ctx, ui) {
  dimScreen(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b5e';
  ctx.font = FONT(52);
  ctx.fillText('DEFEAT', CANVAS_W / 2, 250);
  ctx.fillStyle = COLORS.ink;
  ctx.font = FONT(20, 400);
  ctx.fillText('Your squad has fallen. The banner is lost… for now.', CANVAS_W / 2, 300);
  ctx.fillStyle = COLORS.gold;
  ctx.font = FONT(20);
  ctx.fillText('CLICK TO TRY THIS MAP AGAIN', CANVAS_W / 2, 400);
  ctx.textAlign = 'left';
}

function drawCampaign(ctx, ui) {
  dimScreen(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold;
  ctx.font = FONT(52);
  ctx.fillText('THE ROAD HOME IS YOURS', CANVAS_W / 2, 250);
  ctx.fillStyle = COLORS.ink;
  ctx.font = FONT(20, 400);
  ctx.fillText('All three maps cleared. The Ashen Horde is scattered,', CANVAS_W / 2, 300);
  ctx.fillText('and the Ember Wardens march home beneath their banner.', CANVAS_W / 2, 330);
  ctx.fillStyle = COLORS.gold;
  ctx.font = FONT(20);
  ctx.fillText('CLICK TO PLAY AGAIN', CANVAS_W / 2, 420);
  ctx.textAlign = 'left';
}
