// Taps on the framed screens. A scene that knows where its own rows are can
// answer a tap itself with `tapAt(x, y)` in board coordinates; the dialogue's
// own menu of choices is answered here, because every scene shares it.

import { dialog, DIALOG_BOX } from '../ui/textbox.js';
import { measure, LINE_HEIGHT } from '../engine/font.js';
import { audio } from '../engine/audio.js';

function dialogChoiceAt(b) {
  const c = dialog.choice;
  if (!dialog.visible || !c) return -1;
  const rowsFit = Math.max(3, Math.floor((DIALOG_BOX.y - 8) / LINE_HEIGHT));
  const rows = Math.min(c.options.length, rowsFit);
  const top = Math.max(0, Math.min(c.top ?? 0, c.options.length - rows));
  const width = Math.max(...c.options.map((o) => measure(o))) + 24;
  const height = rows * LINE_HEIGHT + 10;
  const x = 236 - width;
  const y = DIALOG_BOX.y - height - 2;
  if (b.x < x - 6 || b.x > x + width + 6 || b.y < y - 2 || b.y > y + height + 2) return -1;
  const row = Math.floor((b.y - y - 5) / LINE_HEIGHT);
  if (row < 0 || row >= rows) return -1;
  return top + row;
}

export function tapBoard(manager, b, fallback) {
  const at = dialogChoiceAt(b);
  if (at >= 0) {
    if (dialog.choice.index === at) {
      audio.sfx('confirm');
      dialog.finishChoice(at);
    } else {
      dialog.choice.index = at;
      audio.sfx('cursor');
    }
    return;
  }
  const top = manager.current;
  if (top?.tapAt && b.inside && top.tapAt(b.x, b.y)) return;
  fallback();
}
