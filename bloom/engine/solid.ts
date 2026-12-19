/**
 * Where a picture is solid (not see-through), roughly: a small map of it, for telling whether
 * something's hidden behind the picture itself rather than behind the empty frame around it (see
 * SpriteCache.solid, and game/see-through.ts).
 */

/** One cell for every `cell` of the picture's own units, row by row from its top left corner: 1 where it's solid. */
export type Solid = { cols: number; rows: number; cell: number; at: Uint8Array };

/** Is a picture solid at this spot of it (in its own units, from its top left corner)? Off its edge, it isn't. */
export function solidAt(m: Solid, lx: number, ly: number): boolean {
  const c = Math.floor(lx / m.cell);
  const r = Math.floor(ly / m.cell);
  return c >= 0 && r >= 0 && c < m.cols && r < m.rows && m.at[r * m.cols + c] === 1;
}

/**
 * A map of where a picture is solid, from its pixels (red, green, blue, alpha for each, as read back
 * from a canvas it was painted on `cols` wide and `rows` high, each of its pixels `cell` of the
 * picture's own units): solid wherever it's more than half there. (Its soft shadow on the ground,
 * a pane of glass, a thin rail between two of them: not solid.)
 */
export function solidFrom(rgba: ArrayLike<number>, cols: number, rows: number, cell: number): Solid {
  const at = new Uint8Array(cols * rows);
  for (let i = 0; i < at.length; i++) at[i] = (rgba[i * 4 + 3] ?? 0) >= 128 ? 1 : 0;
  return { cols, rows, cell, at };
}
