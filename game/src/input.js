// Ashen Banner — input: mouse and keyboard.
// One job: turn pointer and key events into game actions. It never decides
// whether an action is legal — the world does that.

import { TILE, BOARD_X, BOARD_Y, COLS, ROWS } from './config.js';

/** The End Turn button's rectangle, shared with the renderer. */
export const END_TURN_RECT = { x: 1050, y: 684, w: 190, h: 52 };

function tileFromEvent(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const mx = (event.clientX - rect.left) * scaleX;
  const my = (event.clientY - rect.top) * scaleY;
  const x = Math.floor((mx - BOARD_X) / TILE);
  const y = Math.floor((my - BOARD_Y) / TILE);
  return { mx, my, x, y, onBoard: x >= 0 && y >= 0 && x < COLS && y < ROWS };
}

export function attachInput(canvas, handlers) {
  canvas.addEventListener('click', (event) => {
    const { mx, my, x, y, onBoard } = tileFromEvent(canvas, event);
    if (
      mx >= END_TURN_RECT.x && mx <= END_TURN_RECT.x + END_TURN_RECT.w &&
      my >= END_TURN_RECT.y && my <= END_TURN_RECT.y + END_TURN_RECT.h
    ) {
      handlers.onEndTurn();
      return;
    }
    if (onBoard) handlers.onTileClick(x, y);
    else handlers.onScreenClick();
  });

  canvas.addEventListener('mousemove', (event) => {
    const { x, y, onBoard } = tileFromEvent(canvas, event);
    handlers.onTileHover(onBoard ? { x, y } : null);
  });

  canvas.addEventListener('mouseleave', () => handlers.onTileHover(null));

  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    handlers.onDeselect();
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      handlers.onEndTurn();
    } else if (event.key === 'Tab') {
      event.preventDefault();
      handlers.onCycle();
    } else if (event.key === 'Escape') {
      handlers.onDeselect();
    } else if (event.key === 'a' || event.key === 'A') {
      handlers.onAbility();
    } else if (event.key === 'm' || event.key === 'M') {
      handlers.onToggleSound();
    } else if (event.key === 'w' || event.key === 'W') {
      handlers.onWait();
    }
  });
}
